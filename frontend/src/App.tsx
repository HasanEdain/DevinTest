import { useState, useEffect, useCallback } from 'react'
import './App.css'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Sun,
  Moon,
  Upload,
  FolderUp,
  X,
  ChevronLeft,
  ChevronRight,
  Filter,
  Image as ImageIcon,
  Palette,
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

interface ImageData {
  id: number
  name: string
  owner: string | null
  creator: string | null
  date: string | null
  cost: string | null
  sale_number: number | null
  file_path: string
  thumbnail_path: string | null
  mime_type: string | null
  file_size: number | null
  created_at: string
  updated_at: string
}

interface PaginatedResponse {
  data: ImageData[]
  current_page: number
  last_page: number
  per_page: number
  total: number
}

interface FiltersData {
  owners: string[]
  creators: string[]
  date_range: { min: string | null; max: string | null }
  cost_range: { min: number | null; max: number | null }
}

function App() {
  const [darkMode, setDarkMode] = useState(false)
  const [images, setImages] = useState<ImageData[]>([])
  const [filters, setFilters] = useState<FiltersData | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [selectedImage, setSelectedImage] = useState<ImageData | null>(null)
  const [showUpload, setShowUpload] = useState(false)
  const [showBulkUpload, setShowBulkUpload] = useState(false)
  const [showFilters, setShowFilters] = useState(true)
  const [loading, setLoading] = useState(false)

  // Filter state
  const [filterOwner, setFilterOwner] = useState('')
  const [filterCreator, setFilterCreator] = useState('')
  const [filterDateFrom, setFilterDateFrom] = useState('')
  const [filterDateTo, setFilterDateTo] = useState('')
  const [filterCostMin, setFilterCostMin] = useState('')
  const [filterCostMax, setFilterCostMax] = useState('')
  const [searchText, setSearchText] = useState('')

  // Upload form state
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadName, setUploadName] = useState('')
  const [uploadOwner, setUploadOwner] = useState('')
  const [uploadCreator, setUploadCreator] = useState('')
  const [uploadDate, setUploadDate] = useState('')
  const [uploadCost, setUploadCost] = useState('')
  const [uploadSaleNumber, setUploadSaleNumber] = useState('')
  const [uploadPreview, setUploadPreview] = useState('')

  // Bulk upload state
  const [bulkFiles, setBulkFiles] = useState<File[]>([])
  const [bulkPaths, setBulkPaths] = useState<string[]>([])
  const [bulkUploading, setBulkUploading] = useState(false)

  const getImageUrl = (filePath: string) => {
    const baseUrl = API_URL.replace('/api', '')
    return `${baseUrl}/storage/${filePath}`
  }

  const fetchImages = useCallback(async (page = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page', page.toString())
      params.set('per_page', '24')
      if (filterOwner) params.set('owner', filterOwner)
      if (filterCreator) params.set('creator', filterCreator)
      if (filterDateFrom) params.set('date_from', filterDateFrom)
      if (filterDateTo) params.set('date_to', filterDateTo)
      if (filterCostMin) params.set('cost_min', filterCostMin)
      if (filterCostMax) params.set('cost_max', filterCostMax)
      if (searchText) params.set('search', searchText)

      const response = await fetch(`${API_URL}/images?${params}`)
      const data: PaginatedResponse = await response.json()
      setImages(data.data)
      setCurrentPage(data.current_page)
      setLastPage(data.last_page)
      setTotal(data.total)
    } catch (error) {
      console.error('Failed to fetch images:', error)
    } finally {
      setLoading(false)
    }
  }, [filterOwner, filterCreator, filterDateFrom, filterDateTo, filterCostMin, filterCostMax, searchText])

  const fetchFilters = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/images/filters`)
      const data: FiltersData = await response.json()
      setFilters(data)
    } catch (error) {
      console.error('Failed to fetch filters:', error)
    }
  }, [])

  useEffect(() => {
    fetchImages(1)
    fetchFilters()
  }, [fetchImages, fetchFilters])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadFile) return

    const formData = new FormData()
    formData.append('image', uploadFile)
    formData.append('name', uploadName)
    if (uploadOwner) formData.append('owner', uploadOwner)
    if (uploadCreator) formData.append('creator', uploadCreator)
    if (uploadDate) formData.append('date', uploadDate)
    if (uploadCost) formData.append('cost', uploadCost)
    if (uploadSaleNumber) formData.append('sale_number', uploadSaleNumber)

    try {
      const response = await fetch(`${API_URL}/images`, {
        method: 'POST',
        body: formData,
      })
      if (response.ok) {
        setShowUpload(false)
        resetUploadForm()
        fetchImages(1)
        fetchFilters()
      }
    } catch (error) {
      console.error('Upload failed:', error)
    }
  }

  const handleBulkUpload = async () => {
    if (bulkFiles.length === 0) return
    setBulkUploading(true)

    const formData = new FormData()
    bulkFiles.forEach((file, i) => {
      formData.append(`images[${i}]`, file)
      formData.append(`paths[${i}]`, bulkPaths[i] || file.name)
    })

    try {
      const response = await fetch(`${API_URL}/images/bulk`, {
        method: 'POST',
        body: formData,
      })
      if (response.ok) {
        setShowBulkUpload(false)
        setBulkFiles([])
        setBulkPaths([])
        fetchImages(1)
        fetchFilters()
      }
    } catch (error) {
      console.error('Bulk upload failed:', error)
    } finally {
      setBulkUploading(false)
    }
  }

  const handleBulkFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const imageFiles = files.filter(f => f.type.startsWith('image/'))
    setBulkFiles(imageFiles)
    setBulkPaths(imageFiles.map(f => f.webkitRelativePath || f.name))
  }

  const handleDelete = async (id: number) => {
    try {
      const response = await fetch(`${API_URL}/images/${id}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        setSelectedImage(null)
        fetchImages(currentPage)
        fetchFilters()
      }
    } catch (error) {
      console.error('Delete failed:', error)
    }
  }

  const resetUploadForm = () => {
    setUploadFile(null)
    setUploadName('')
    setUploadOwner('')
    setUploadCreator('')
    setUploadDate('')
    setUploadCost('')
    setUploadSaleNumber('')
    setUploadPreview('')
  }

  const clearFilters = () => {
    setFilterOwner('')
    setFilterCreator('')
    setFilterDateFrom('')
    setFilterDateTo('')
    setFilterCostMin('')
    setFilterCostMax('')
    setSearchText('')
  }

  const hasActiveFilters = filterOwner || filterCreator || filterDateFrom || filterDateTo || filterCostMin || filterCostMax || searchText

  const bgClass = darkMode
    ? 'bg-zinc-950 text-zinc-100'
    : 'bg-amber-50 text-zinc-800'

  const cardBg = darkMode
    ? 'bg-zinc-900 border-zinc-800'
    : 'bg-white border-amber-200'

  const sidebarBg = darkMode
    ? 'bg-zinc-900 border-zinc-800'
    : 'bg-rose-50 border-amber-200'

  const headerBg = darkMode
    ? 'bg-zinc-900 border-zinc-800'
    : 'bg-gradient-to-r from-rose-100 via-amber-100 to-teal-100 border-amber-200'

  const inputBg = darkMode
    ? 'bg-zinc-800 border-zinc-700 text-zinc-100'
    : 'bg-white border-amber-300 text-zinc-800'

  const accentBtn = darkMode
    ? 'bg-rose-700 hover:bg-rose-600 text-white'
    : 'bg-rose-400 hover:bg-rose-500 text-white'

  const secondaryBtn = darkMode
    ? 'bg-teal-700 hover:bg-teal-600 text-white'
    : 'bg-teal-400 hover:bg-teal-500 text-white'

  return (
    <div className={`min-h-screen transition-colors duration-300 ${bgClass}`}>
      {/* Header */}
      <header className={`sticky top-0 z-40 border-b px-6 py-4 ${headerBg}`}>
        <div className="flex items-center justify-between max-w-screen-2xl mx-auto">
          <div className="flex items-center gap-3">
            <Palette className={darkMode ? 'text-rose-400' : 'text-rose-500'} size={32} />
            <h1 className={`text-2xl font-bold tracking-tight ${darkMode ? 'text-zinc-100' : 'text-zinc-800'}`}>
              Image Gallery
            </h1>
            {total > 0 && (
              <Badge variant="secondary" className={darkMode ? 'bg-zinc-800 text-zinc-300' : 'bg-amber-200 text-amber-800'}>
                {total} images
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className={`gap-2 ${darkMode ? 'border-zinc-700 text-zinc-300 hover:bg-zinc-800' : 'border-amber-300 text-zinc-700 hover:bg-amber-100'}`}
            >
              <Filter size={16} />
              Filters
            </Button>

            <Dialog open={showUpload} onOpenChange={(open) => { setShowUpload(open); if (!open) resetUploadForm() }}>
              <DialogTrigger asChild>
                <Button size="sm" className={`gap-2 ${accentBtn}`}>
                  <Upload size={16} />
                  Upload
                </Button>
              </DialogTrigger>
              <DialogContent className={`max-w-md ${darkMode ? 'bg-zinc-900 border-zinc-700 text-zinc-100' : 'bg-white border-amber-200'}`}>
                <DialogHeader>
                  <DialogTitle className={darkMode ? 'text-zinc-100' : 'text-zinc-800'}>Upload Image</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleUpload} className="space-y-4">
                  <div>
                    <Label className={darkMode ? 'text-zinc-300' : 'text-zinc-700'}>Image File *</Label>
                    <Input
                      type="file"
                      accept="image/*"
                      className={`mt-1 ${inputBg}`}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          setUploadFile(file)
                          setUploadPreview(URL.createObjectURL(file))
                          if (!uploadName) setUploadName(file.name.replace(/\.[^/.]+$/, ''))
                        }
                      }}
                    />
                    {uploadPreview && (
                      <img src={uploadPreview} alt="Preview" className="mt-2 h-32 w-full object-cover rounded-lg border" />
                    )}
                  </div>
                  <div>
                    <Label className={darkMode ? 'text-zinc-300' : 'text-zinc-700'}>Name *</Label>
                    <Input value={uploadName} onChange={e => setUploadName(e.target.value)} className={`mt-1 ${inputBg}`} required />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className={darkMode ? 'text-zinc-300' : 'text-zinc-700'}>Owner</Label>
                      <Input value={uploadOwner} onChange={e => setUploadOwner(e.target.value)} className={`mt-1 ${inputBg}`} />
                    </div>
                    <div>
                      <Label className={darkMode ? 'text-zinc-300' : 'text-zinc-700'}>Creator</Label>
                      <Input value={uploadCreator} onChange={e => setUploadCreator(e.target.value)} className={`mt-1 ${inputBg}`} />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label className={darkMode ? 'text-zinc-300' : 'text-zinc-700'}>Date</Label>
                      <Input type="date" value={uploadDate} onChange={e => setUploadDate(e.target.value)} className={`mt-1 ${inputBg}`} />
                    </div>
                    <div>
                      <Label className={darkMode ? 'text-zinc-300' : 'text-zinc-700'}>Cost</Label>
                      <Input type="number" step="0.01" value={uploadCost} onChange={e => setUploadCost(e.target.value)} className={`mt-1 ${inputBg}`} />
                    </div>
                    <div>
                      <Label className={darkMode ? 'text-zinc-300' : 'text-zinc-700'}>Sale #</Label>
                      <Input type="number" value={uploadSaleNumber} onChange={e => setUploadSaleNumber(e.target.value)} className={`mt-1 ${inputBg}`} />
                    </div>
                  </div>
                  <Button type="submit" className={`w-full ${accentBtn}`} disabled={!uploadFile || !uploadName}>
                    Upload Image
                  </Button>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={showBulkUpload} onOpenChange={(open) => { setShowBulkUpload(open); if (!open) { setBulkFiles([]); setBulkPaths([]) } }}>
              <DialogTrigger asChild>
                <Button size="sm" className={`gap-2 ${secondaryBtn}`}>
                  <FolderUp size={16} />
                  Bulk Upload
                </Button>
              </DialogTrigger>
              <DialogContent className={`max-w-lg ${darkMode ? 'bg-zinc-900 border-zinc-700 text-zinc-100' : 'bg-white border-amber-200'}`}>
                <DialogHeader>
                  <DialogTitle className={darkMode ? 'text-zinc-100' : 'text-zinc-800'}>Bulk Upload from Folder</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <p className={`text-sm ${darkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>
                    Select a folder with structure: <code className={`px-1 py-0.5 rounded text-xs ${darkMode ? 'bg-zinc-800' : 'bg-amber-100'}`}>date/owner/creator/price/filename</code>
                  </p>
                  <div>
                    <Label className={darkMode ? 'text-zinc-300' : 'text-zinc-700'}>Select Folder</Label>
                    {/* @ts-expect-error webkitdirectory is a non-standard HTML attribute */}
                    <Input type="file" webkitdirectory="" multiple className={`mt-1 ${inputBg}`} onChange={handleBulkFileSelect} />
                  </div>
                  {bulkFiles.length > 0 && (
                    <div className={`p-3 rounded-lg ${darkMode ? 'bg-zinc-800' : 'bg-amber-50'}`}>
                      <p className={`text-sm font-medium ${darkMode ? 'text-zinc-300' : 'text-zinc-700'}`}>
                        {bulkFiles.length} images found
                      </p>
                      <div className="mt-2 max-h-40 overflow-y-auto space-y-1">
                        {bulkFiles.slice(0, 20).map((_file, i) => (
                          <p key={i} className={`text-xs truncate ${darkMode ? 'text-zinc-500' : 'text-zinc-500'}`}>
                            {bulkPaths[i]}
                          </p>
                        ))}
                        {bulkFiles.length > 20 && (
                          <p className={`text-xs ${darkMode ? 'text-zinc-500' : 'text-zinc-500'}`}>
                            ...and {bulkFiles.length - 20} more
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                  <Button
                    className={`w-full ${secondaryBtn}`}
                    disabled={bulkFiles.length === 0 || bulkUploading}
                    onClick={handleBulkUpload}
                  >
                    {bulkUploading ? 'Uploading...' : `Upload ${bulkFiles.length} Images`}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <Separator orientation="vertical" className="h-6 mx-1" />

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDarkMode(!darkMode)}
              className={darkMode ? 'text-amber-400 hover:bg-zinc-800' : 'text-zinc-600 hover:bg-amber-200'}
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </Button>
          </div>
        </div>
      </header>

      <div className="flex max-w-screen-2xl mx-auto">
        {/* Sidebar Filters */}
        {showFilters && (
          <aside className={`w-72 min-w-72 border-r p-5 space-y-5 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto ${sidebarBg}`}>
            <div className="flex items-center justify-between">
              <h2 className={`font-semibold text-lg ${darkMode ? 'text-zinc-200' : 'text-zinc-700'}`}>Filters</h2>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className={`text-xs ${darkMode ? 'text-zinc-400 hover:text-zinc-200' : 'text-zinc-500 hover:text-zinc-700'}`}>
                  Clear all
                </Button>
              )}
            </div>

            <div>
              <Label className={`text-sm ${darkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>Search by Name</Label>
              <Input
                placeholder="Type to search..."
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
                className={`mt-1 ${inputBg}`}
              />
            </div>

            <div>
              <Label className={`text-sm ${darkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>Owner</Label>
              <Select value={filterOwner} onValueChange={(val) => setFilterOwner(val === '_all_' ? '' : val)}>
                <SelectTrigger className={`mt-1 ${inputBg}`}>
                  <SelectValue placeholder="All Owners" />
                </SelectTrigger>
                <SelectContent className={darkMode ? 'bg-zinc-800 border-zinc-700' : 'bg-white border-amber-200'}>
                  <SelectItem value="_all_">All Owners</SelectItem>
                  {filters?.owners.map(owner => (
                    <SelectItem key={owner} value={owner}>{owner}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className={`text-sm ${darkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>Creator</Label>
              <Select value={filterCreator} onValueChange={(val) => setFilterCreator(val === '_all_' ? '' : val)}>
                <SelectTrigger className={`mt-1 ${inputBg}`}>
                  <SelectValue placeholder="All Creators" />
                </SelectTrigger>
                <SelectContent className={darkMode ? 'bg-zinc-800 border-zinc-700' : 'bg-white border-amber-200'}>
                  <SelectItem value="_all_">All Creators</SelectItem>
                  {filters?.creators.map(creator => (
                    <SelectItem key={creator} value={creator}>{creator}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator className={darkMode ? 'bg-zinc-800' : 'bg-amber-200'} />

            <div>
              <Label className={`text-sm ${darkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>Date Range</Label>
              <div className="mt-1 space-y-2">
                <Input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} className={inputBg} placeholder="From" />
                <Input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} className={inputBg} placeholder="To" />
              </div>
            </div>

            <div>
              <Label className={`text-sm ${darkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>Cost Range</Label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <Input type="number" step="0.01" placeholder="Min" value={filterCostMin} onChange={e => setFilterCostMin(e.target.value)} className={inputBg} />
                <Input type="number" step="0.01" placeholder="Max" value={filterCostMax} onChange={e => setFilterCostMax(e.target.value)} className={inputBg} />
              </div>
            </div>
          </aside>
        )}

        {/* Main Content */}
        <main className="flex-1 p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className={`animate-spin rounded-full h-12 w-12 border-4 border-t-transparent ${darkMode ? 'border-rose-500' : 'border-rose-400'}`} />
            </div>
          ) : images.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-96 gap-4">
              <ImageIcon size={64} className={darkMode ? 'text-zinc-700' : 'text-amber-300'} />
              <h2 className={`text-xl font-semibold ${darkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
                {hasActiveFilters ? 'No images match your filters' : 'No images yet'}
              </h2>
              <p className={`text-sm ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>
                {hasActiveFilters ? 'Try adjusting your filters' : 'Upload some images to get started'}
              </p>
              {!hasActiveFilters && (
                <Button className={accentBtn} onClick={() => setShowUpload(true)}>
                  <Upload size={16} className="mr-2" />
                  Upload Your First Image
                </Button>
              )}
            </div>
          ) : (
            <>
              {/* Image Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
                {images.map(image => (
                  <Card
                    key={image.id}
                    className={`group cursor-pointer overflow-hidden transition-all duration-200 hover:shadow-lg hover:-translate-y-1 ${cardBg}`}
                    onClick={() => setSelectedImage(image)}
                  >
                    <div className="aspect-square overflow-hidden">
                      <img
                        src={getImageUrl(image.file_path)}
                        alt={image.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://placehold.co/400x400/f5e6d3/b8860b?text=No+Image'
                        }}
                      />
                    </div>
                    <CardContent className="p-3">
                      <h3 className={`font-medium text-sm truncate ${darkMode ? 'text-zinc-200' : 'text-zinc-700'}`}>
                        {image.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {image.creator && (
                          <Badge variant="secondary" className={`text-xs ${darkMode ? 'bg-zinc-800 text-teal-400' : 'bg-teal-100 text-teal-700'}`}>
                            {image.creator}
                          </Badge>
                        )}
                        {image.cost && (
                          <Badge variant="secondary" className={`text-xs ${darkMode ? 'bg-zinc-800 text-amber-400' : 'bg-amber-100 text-amber-700'}`}>
                            ${parseFloat(image.cost).toFixed(2)}
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Pagination */}
              {lastPage > 1 && (
                <div className="flex items-center justify-center gap-4 mt-8">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => fetchImages(currentPage - 1)}
                    className={darkMode ? 'border-zinc-700 text-zinc-300 hover:bg-zinc-800' : 'border-amber-300 hover:bg-amber-100'}
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </Button>
                  <span className={`text-sm ${darkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>
                    Page {currentPage} of {lastPage}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= lastPage}
                    onClick={() => fetchImages(currentPage + 1)}
                    className={darkMode ? 'border-zinc-700 text-zinc-300 hover:bg-zinc-800' : 'border-amber-300 hover:bg-amber-100'}
                  >
                    Next
                    <ChevronRight size={16} />
                  </Button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Image Detail Modal */}
      <Dialog open={!!selectedImage} onOpenChange={(open) => { if (!open) setSelectedImage(null) }}>
        <DialogContent className={`max-w-3xl ${darkMode ? 'bg-zinc-900 border-zinc-700 text-zinc-100' : 'bg-white border-amber-200'}`}>
          {selectedImage && (
            <div className="space-y-4">
              <div className="relative rounded-xl overflow-hidden">
                <img
                  src={getImageUrl(selectedImage.file_path)}
                  alt={selectedImage.name}
                  className="w-full max-h-96 object-contain bg-zinc-100 dark:bg-zinc-800"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://placehold.co/800x600/f5e6d3/b8860b?text=No+Image'
                  }}
                />
              </div>
              <div>
                <h2 className={`text-xl font-bold ${darkMode ? 'text-zinc-100' : 'text-zinc-800'}`}>{selectedImage.name}</h2>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {selectedImage.owner && (
                    <div className={`p-3 rounded-lg ${darkMode ? 'bg-zinc-800' : 'bg-rose-50'}`}>
                      <p className={`text-xs font-medium ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Owner</p>
                      <p className={`text-sm ${darkMode ? 'text-zinc-200' : 'text-zinc-700'}`}>{selectedImage.owner}</p>
                    </div>
                  )}
                  {selectedImage.creator && (
                    <div className={`p-3 rounded-lg ${darkMode ? 'bg-zinc-800' : 'bg-teal-50'}`}>
                      <p className={`text-xs font-medium ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Creator</p>
                      <p className={`text-sm ${darkMode ? 'text-zinc-200' : 'text-zinc-700'}`}>{selectedImage.creator}</p>
                    </div>
                  )}
                  {selectedImage.date && (
                    <div className={`p-3 rounded-lg ${darkMode ? 'bg-zinc-800' : 'bg-amber-50'}`}>
                      <p className={`text-xs font-medium ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Date</p>
                      <p className={`text-sm ${darkMode ? 'text-zinc-200' : 'text-zinc-700'}`}>{new Date(selectedImage.date).toLocaleDateString()}</p>
                    </div>
                  )}
                  {selectedImage.cost && (
                    <div className={`p-3 rounded-lg ${darkMode ? 'bg-zinc-800' : 'bg-violet-50'}`}>
                      <p className={`text-xs font-medium ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Cost</p>
                      <p className={`text-sm ${darkMode ? 'text-zinc-200' : 'text-zinc-700'}`}>${parseFloat(selectedImage.cost).toFixed(2)}</p>
                    </div>
                  )}
                  {selectedImage.sale_number !== null && (
                    <div className={`p-3 rounded-lg ${darkMode ? 'bg-zinc-800' : 'bg-sky-50'}`}>
                      <p className={`text-xs font-medium ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Sale Number</p>
                      <p className={`text-sm ${darkMode ? 'text-zinc-200' : 'text-zinc-700'}`}>#{selectedImage.sale_number}</p>
                    </div>
                  )}
                  {selectedImage.file_size && (
                    <div className={`p-3 rounded-lg ${darkMode ? 'bg-zinc-800' : 'bg-lime-50'}`}>
                      <p className={`text-xs font-medium ${darkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>File Size</p>
                      <p className={`text-sm ${darkMode ? 'text-zinc-200' : 'text-zinc-700'}`}>{(selectedImage.file_size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm('Are you sure you want to delete this image?')) {
                      handleDelete(selectedImage.id)
                    }
                  }}
                >
                  <X size={14} className="mr-1" />
                  Delete
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default App
