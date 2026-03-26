<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Image extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'owner',
        'creator',
        'date',
        'cost',
        'sale_number',
        'file_path',
        'thumbnail_path',
        'mime_type',
        'file_size',
    ];

    protected $casts = [
        'date' => 'date',
        'cost' => 'decimal:2',
        'sale_number' => 'integer',
        'file_size' => 'integer',
    ];
}
