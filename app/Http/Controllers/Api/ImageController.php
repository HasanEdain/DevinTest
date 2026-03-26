<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Image;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageController extends Controller
{
    /**
     * Display a listing of images with optional filters.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Image::query();

        if ($request->filled('owner')) {
            $query->where('owner', $request->input('owner'));
        }

        if ($request->filled('creator')) {
            $query->where('creator', $request->input('creator'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('date', '>=', $request->input('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('date', '<=', $request->input('date_to'));
        }

        if ($request->filled('cost_min')) {
            $query->where('cost', '>=', $request->input('cost_min'));
        }

        if ($request->filled('cost_max')) {
            $query->where('cost', '<=', $request->input('cost_max'));
        }

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where('name', 'like', "%{$search}%");
        }

        $sortBy = $request->input('sort_by', 'created_at');
        $sortDir = $request->input('sort_dir', 'desc');
        $allowedSorts = ['name', 'owner', 'creator', 'date', 'cost', 'sale_number', 'created_at'];
        if (in_array($sortBy, $allowedSorts)) {
            $query->orderBy($sortBy, $sortDir === 'asc' ? 'asc' : 'desc');
        }

        $perPage = min((int) $request->input('per_page', 24), 100);
        $images = $query->paginate($perPage);

        return response()->json($images);
    }

    /**
     * Store a newly created image.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'image' => 'required|image|max:20480',
            'name' => 'required|string|max:255',
            'owner' => 'nullable|string|max:255',
            'creator' => 'nullable|string|max:255',
            'date' => 'nullable|date',
            'cost' => 'nullable|numeric|min:0',
            'sale_number' => 'nullable|integer|min:0',
        ]);

        $file = $request->file('image');
        $filename = Str::uuid() . '.' . $file->getClientOriginalExtension();
        $path = $file->storeAs('images', $filename, 'public');

        $image = Image::create([
            'name' => $validated['name'],
            'owner' => $validated['owner'] ?? null,
            'creator' => $validated['creator'] ?? null,
            'date' => $validated['date'] ?? null,
            'cost' => $validated['cost'] ?? null,
            'sale_number' => $validated['sale_number'] ?? null,
            'file_path' => $path,
            'mime_type' => $file->getMimeType(),
            'file_size' => $file->getSize(),
        ]);

        return response()->json($image, 201);
    }

    /**
     * Bulk upload images. Accepts multiple files with metadata parsed from folder structure.
     * Folder structure: {date}/{owner}/{creator}/{price}/{name}
     */
    public function bulkStore(Request $request): JsonResponse
    {
        $request->validate([
            'images' => 'required|array|min:1',
            'images.*' => 'required|image|max:20480',
            'paths' => 'required|array|min:1',
            'paths.*' => 'required|string',
        ]);

        $files = $request->file('images');
        $paths = $request->input('paths');
        $created = [];

        foreach ($files as $index => $file) {
            $relativePath = $paths[$index] ?? '';
            $metadata = $this->parsePathMetadata($relativePath);

            $filename = Str::uuid() . '.' . $file->getClientOriginalExtension();
            $storedPath = $file->storeAs('images', $filename, 'public');

            $image = Image::create([
                'name' => $metadata['name'],
                'owner' => $metadata['owner'],
                'creator' => $metadata['creator'],
                'date' => $metadata['date'],
                'cost' => $metadata['cost'],
                'sale_number' => null,
                'file_path' => $storedPath,
                'mime_type' => $file->getMimeType(),
                'file_size' => $file->getSize(),
            ]);

            $created[] = $image;
        }

        return response()->json([
            'message' => count($created) . ' images uploaded successfully.',
            'images' => $created,
        ], 201);
    }

    /**
     * Parse metadata from relative file path.
     * Expected structure: {date}/{owner}/{creator}/{price}/{filename}
     */
    private function parsePathMetadata(string $path): array
    {
        $parts = explode('/', trim($path, '/'));
        $filename = array_pop($parts);
        $name = pathinfo($filename, PATHINFO_FILENAME);

        return [
            'date' => $parts[0] ?? null,
            'owner' => $parts[1] ?? null,
            'creator' => $parts[2] ?? null,
            'cost' => isset($parts[3]) && is_numeric($parts[3]) ? (float) $parts[3] : null,
            'name' => $name,
        ];
    }

    /**
     * Display the specified image.
     */
    public function show(string $id): JsonResponse
    {
        $image = Image::findOrFail($id);
        return response()->json($image);
    }

    /**
     * Update the specified image metadata.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $image = Image::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'owner' => 'nullable|string|max:255',
            'creator' => 'nullable|string|max:255',
            'date' => 'nullable|date',
            'cost' => 'nullable|numeric|min:0',
            'sale_number' => 'nullable|integer|min:0',
        ]);

        $image->update($validated);

        return response()->json($image);
    }

    /**
     * Remove the specified image.
     */
    public function destroy(string $id): JsonResponse
    {
        $image = Image::findOrFail($id);

        if ($image->file_path && Storage::disk('public')->exists($image->file_path)) {
            Storage::disk('public')->delete($image->file_path);
        }

        $image->delete();

        return response()->json(['message' => 'Image deleted successfully.']);
    }

    /**
     * Get distinct filter values for dropdowns.
     */
    public function filters(): JsonResponse
    {
        return response()->json([
            'owners' => Image::distinct()->whereNotNull('owner')->pluck('owner')->sort()->values(),
            'creators' => Image::distinct()->whereNotNull('creator')->pluck('creator')->sort()->values(),
            'date_range' => [
                'min' => Image::min('date'),
                'max' => Image::max('date'),
            ],
            'cost_range' => [
                'min' => Image::min('cost'),
                'max' => Image::max('cost'),
            ],
        ]);
    }
}
