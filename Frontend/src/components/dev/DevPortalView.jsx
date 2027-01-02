'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileArchive,
  GraduationCap,
  Heart,
  ImagePlus,
  Layers,
  Loader2,
  Lock,
  MessageSquareText,
  Pencil,
  Plus,
  Search,
  Star,
  Store,
  Terminal,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import VerifiedBadge from '@/components/common/VerifiedBadge';
import AmbassadorManagerTab from '@/components/dev/AmbassadorManagerTab';
import CoDevelopersTab from '@/components/dev/CoDevelopersTab';
import UserFeedbacksTab from '@/components/dev/UserFeedbacksTab';
import {
  AI_PRODUCT_TYPES,
  CATEGORIES,
  DSA_FILTER_GROUPS,
  GD_TEMPLATE_TYPES,
  PORTFOLIO_UI_TYPES,
} from '@/data/categories';
import { apiRequest } from '@/lib/apiClient';
import { compressProfileImageFile } from '@/utils/freelancer';
import { compressToZipPackage, formatBytes } from '@/utils/zipCompressor';

const SUB_DOMAIN_PRESETS = {
  'resume-cv': GD_TEMPLATE_TYPES.map((t) => ({ id: t.id, label: t.label })),
  'personal-portfolio': PORTFOLIO_UI_TYPES.map((t) => ({ id: t.id, label: t.label })),
  'ai-products': AI_PRODUCT_TYPES.map((t) => ({ id: t.id, label: t.label })),
};

const FORMAT_PLACEHOLDER = {
  'resume-cv': 'e.g. Canva + Figma + PPTX + PDF',
  'personal-portfolio': 'e.g. Next.js + Tailwind Source Code',
  'dsa-coding': 'e.g. PDF Notes / Curated Sheet (ZIP)',
  'ai-products': 'e.g. Python + FastAPI + LLM Workflow (ZIP)',
};

function createEmptyForm() {
  return {
    categoryId: '',
    subDomain: '',
    dsaMainFilter: '',
    dsaSubFilter: '',
    dsaResourceType: 'practice',
    title: '',
    description: '',
    format: '',
    badge: 'NEW',
    price: '0',
    originalPrice: '',
    imageUrl: '',
    galleryImages: [],
    imageStoragePaths: [],
    demoUrl: '',
    zipStoragePath: '',
    zipFileName: '',
    zipSizeBytes: null,
    zipOriginalBytes: null,
    zipSavedPct: 0,
    techStackText: '',
    notesTotal: '',
    notesCategory: '',
    notesVisuals: '',
    notesTopics: '',
    wgTotalQuestions: '',
    wgCategory: '',
    wgSolutions: '',
    wgTopics: '',
    isPublished: true,
  };
}

function productToForm(product) {
  const extras = Array.isArray(product.images)
    ? product.images.filter((url) => url && url !== product.image).slice(0, 3)
    : [];
  const subLabel =
    product.categoryId === 'dsa-coding'
      ? product.dsaSubFilter || product.subDomain || ''
      : product.subDomain || '';

  return {
    categoryId: product.categoryId || '',
    subDomain: subLabel,
    dsaMainFilter: product.dsaMainFilter || '',
    dsaSubFilter: product.dsaSubFilter || '',
    dsaResourceType:
      product.resourceType || (product.notesDetails ? 'notes' : 'practice'),
    title: product.title || '',
    description: product.description || '',
    format: product.format || '',
    badge: product.badge || (Number(product.price) === 0 ? 'FREE' : 'NEW'),
    price: String(product.price ?? 0),
    originalPrice:
      Number(product.price) > 0 &&
      product.originalPrice !== undefined &&
      product.originalPrice !== null
        ? String(product.originalPrice)
        : '',
    imageUrl: product.image || '',
    galleryImages:
      product.categoryId === 'resume-cv' || product.categoryId === 'ai-products'
        ? extras
        : [],
    imageStoragePaths: Array.isArray(product.imageStoragePaths)
      ? product.imageStoragePaths
      : [],
    demoUrl: product.categoryId === 'personal-portfolio' ? product.demoUrl || '' : '',
    zipStoragePath: product.zipStoragePath || '',
    zipFileName: product.zipFileName || '',
    zipSizeBytes:
      product.zipSizeBytes !== null && product.zipSizeBytes !== undefined
        ? Number(product.zipSizeBytes)
        : null,
    zipOriginalBytes: null,
    zipSavedPct: 0,
    techStackText:
      product.categoryId === 'personal-portfolio' && Array.isArray(product.techStack)
        ? product.techStack.join(', ')
        : '',
    notesTotal: product.notesDetails?.totalNotes || '',
    notesCategory: product.notesDetails?.notesCategory || '',
    notesVisuals: product.notesDetails?.visualsIncluded || '',
    notesTopics: product.notesDetails?.topicsCovered || '',
    wgTotalQuestions: product.whatYouGet?.totalQuestions || '',
    wgCategory: product.whatYouGet?.questionCategory || '',
    wgSolutions: product.whatYouGet?.solutionsAvailable || '',
    wgTopics: product.whatYouGet?.topicsCovered || '',
    isPublished: product.isPublished !== false,
  };
}

function LiveDemoProductCard({ form }) {
  const categoryObj = CATEGORIES.find((c) => c.id === form.categoryId) || null;
  const isPortfolio = form.categoryId === 'personal-portfolio';
  const supportsGallery =
    form.categoryId === 'resume-cv' || form.categoryId === 'ai-products';
  const priceNum = Math.max(0, Number(form.price) || 0);
  const origNum =
    !priceNum || !form.originalPrice
      ? 0
      : Math.max(0, Number(form.originalPrice) || 0);
  const isFree = priceNum === 0;
  const discountPct =
    !isFree && origNum > priceNum
      ? Math.round(((origNum - priceNum) / origNum) * 100)
      : 0;
  const couponPrice = isFree ? 0 : Math.max(1, Math.round(priceNum * 0.9));
  const previewImg =
    form.imageUrl.trim() || categoryObj?.image || '/images/categories/cat-gd.jpg';
  const badgeText = form.badge.trim() || (isFree ? 'FREE' : 'NEW');
  const displayTitle = form.title.trim() || 'Your Template Title';
  const displayFormat =
    form.format.trim() ||
    (FORMAT_PLACEHOLDER[form.categoryId] || 'Digital Resource').replace(/^e\.g\.\s*/i, '');

  const subDomainLabel = (() => {
    if (!form.categoryId) return 'Select sub-domain';
    if (form.categoryId === 'dsa-coding') {
      const grp = DSA_FILTER_GROUPS.find((g) => g.id === form.dsaMainFilter);
      const sub = grp?.subs.find((s) => s.id === form.dsaSubFilter);
      const kind = form.dsaResourceType === 'notes' ? 'Notes' : 'Practice';
      return (
        [grp?.label, sub?.label, sub ? kind : null].filter(Boolean).join(' · ') ||
        'Choose DSA topic'
      );
    }
    const found = (SUB_DOMAIN_PRESETS[form.categoryId] || []).find(
      (s) => s.id === form.subDomain
    );
    return found?.label || form.subDomain || 'Select sub-domain';
  })();

  const totalImages = (form.imageUrl ? 1 : 0) + (supportsGallery ? form.galleryImages.length : 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2f7572]">
          Live Store Card Demo
        </p>
        <span className="text-[11px] font-medium text-slate-500 bg-white border border-[#dceae8] px-2.5 py-0.5 rounded-full">
          Preview
        </span>
      </div>

      {/* Exact Storefront Product Card Preview */}
      <div className="bg-white border border-[#dceae8] rounded-2xl overflow-hidden flex flex-col shadow-[0_8px_24px_-16px_rgba(15,23,42,0.16)] max-w-xs mx-auto lg:max-w-none">
        <div
          className={`relative aspect-[4/3] overflow-hidden ${
            form.categoryId === 'dsa-coding'
              ? 'bg-white p-2.5 border-b border-[#edf4f3]'
              : 'bg-[#f8fbfb]'
          }`}
        >
          <img
            src={previewImg}
            alt={displayTitle}
            onError={(e) => {
              e.currentTarget.src =
                categoryObj?.image || '/images/categories/cat-gd.jpg';
            }}
            className={`w-full h-full object-cover object-top ${
              form.categoryId === 'dsa-coding' ? 'rounded-md' : ''
            }`}
          />
          <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-slate-800 text-[10px] font-bold uppercase tracking-wide border border-slate-100 shadow-sm">
            {badgeText}
          </span>
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 border border-slate-100 shadow-sm text-[11px] font-semibold text-slate-800 tabular-nums">
            <span>5.0</span>
            <Star className="w-3 h-3 fill-[#2f7572] text-[#2f7572]" />
            <span className="text-slate-300">|</span>
            <span className="text-slate-500 font-medium">0</span>
          </span>
        </div>

        <div className="p-3.5 space-y-2">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-1">
                {displayTitle}
              </h3>
              <Heart
                className="w-4 h-4 text-slate-300 shrink-0 mt-0.5"
                strokeWidth={1.8}
              />
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {displayFormat}
            </p>
          </div>

          <div className="space-y-1 pt-0.5">
            <div className="flex items-center justify-between gap-2">
              {isFree ? (
                <span className="flex-1 h-8 px-4 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-xs font-bold text-[#2f7572] inline-flex items-center justify-center">
                  Free
                </span>
              ) : (
                <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 min-w-0">
                  <span className="text-base font-bold text-slate-900 tabular-nums">
                    ₹{priceNum}
                  </span>
                  {origNum > priceNum && (
                    <span className="text-xs text-slate-400 line-through tabular-nums">
                      ₹{origNum}
                    </span>
                  )}
                  {discountPct > 0 && (
                    <span className="text-xs font-semibold text-[#2f7572]">
                      {discountPct}% OFF
                    </span>
                  )}
                </div>
              )}

              <div className="flex items-center gap-1.5 shrink-0">
                {isPortfolio && form.demoUrl.trim() && (
                  <span className="h-8 px-2.5 rounded-full border border-[#cde4e1] bg-[#fafdfd] text-[11px] font-semibold text-[#2f7572] inline-flex items-center gap-1">
                    <span>Live Preview</span>
                    <ExternalLink className="w-3 h-3" />
                  </span>
                )}
                {!isFree && (
                  <span className="w-7 h-7 rounded-full bg-[#ebf6f5] text-[#2f7572] inline-flex items-center justify-center">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
            </div>

            {!isFree && (
              <p className="text-xs text-slate-600 leading-tight">
                <span className="font-semibold text-[#2f7572]">Get At</span>{' '}
                <span className="font-bold text-slate-900 tabular-nums">
                  ₹{couponPrice}
                </span>{' '}
                with coupon
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Placement & Package Summary */}
      <div className="rounded-xl border border-[#dceae8] bg-white px-4 py-3 text-xs space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-500">Category</span>
          <span className="font-semibold text-slate-900">
            {categoryObj?.name || 'Not chosen yet'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-500">Sub-Domain</span>
          <span className="font-semibold text-[#2f7572] text-right">
            {subDomainLabel}
          </span>
        </div>
        {supportsGallery && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Preview Images</span>
            <span className="font-semibold text-slate-800">
              {totalImages} / 4
            </span>
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-500">ZIP File</span>
          <span
            className={`font-semibold truncate max-w-[175px] ${
              form.zipStoragePath ? 'text-emerald-700' : 'text-amber-600'
            }`}
          >
            {form.zipStoragePath
              ? `${form.zipFileName || 'Uploaded'}${
                  form.zipSizeBytes ? ` (${formatBytes(form.zipSizeBytes)})` : ''
                }`
              : 'Not uploaded'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-500">Visibility</span>
          <span className="font-semibold text-slate-800">
            {form.isPublished ? 'Published (Live)' : 'Draft (Hidden)'}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function DevPortalView({
  products = [],
  loading = false,
  onReload,
  onRefreshStoreProducts,
  goBack,
  backLabel = 'Back to Home',
  showToast,
  portalMode = 'developer', // 'developer' | 'manager'
  apiBasePath = '/products/dev',
  currentUserName = '',
}) {
  const isManagerMode = portalMode === 'manager';
  const [portalTab, setPortalTab] = useState('templates'); // 'templates' | 'ambassadors' | 'co-developers' | 'feedbacks'
  const [ownershipFilter, setOwnershipFilter] = useState('all'); // 'all' | 'mine'
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mode, setMode] = useState('list'); // 'list' | 'form'
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [uploadingZip, setUploadingZip] = useState(false);
  const [zipStatusText, setZipStatusText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const imageInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const zipInputRef = useRef(null);

  const labelClass = 'block text-xs font-semibold text-slate-700 mb-1.5';
  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg border border-[#cfe2df] bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572] focus:ring-2 focus:ring-[#2f7572]/10';

  const isPortfolio = form.categoryId === 'personal-portfolio';
  const isDsa = form.categoryId === 'dsa-coding';
  const supportsGallery =
    form.categoryId === 'resume-cv' || form.categoryId === 'ai-products';
  const isFreePrice = (Number(form.price) || 0) === 0;

  const stats = useMemo(() => {
    const total = products.length;
    const published = products.filter((p) => p.isPublished !== false).length;
    const drafts = total - published;
    const freeCount = products.filter((p) => Number(p.price) === 0).length;
    const myItems = products.filter((p) => p.canEdit === true).length;
    return { total, published, drafts, freeCount, myItems };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (isManagerMode && ownershipFilter === 'mine' && p.canEdit !== true) {
        return false;
      }
      if (filterCategory !== 'all' && p.categoryId !== filterCategory) return false;
      if (!q) return true;
      return (
        String(p.title || '').toLowerCase().includes(q) ||
        String(p.subDomain || '').toLowerCase().includes(q) ||
        String(p.format || '').toLowerCase().includes(q)
      );
    });
  }, [products, filterCategory, searchQuery, isManagerMode, ownershipFilter]);

  const activeDsaGroup = DSA_FILTER_GROUPS.find(
    (g) => g.id === form.dsaMainFilter
  );

  const openAddForm = () => {
    setEditingId(null);
    setForm(createEmptyForm());
    setZipStatusText('');
    setMode('form');
  };

  const openEditForm = (product) => {
    if (isManagerMode && product.canEdit !== true) {
      showToast?.('You can only edit store items that you created.');
      return;
    }
    setEditingId(product.id);
    setForm(productToForm(product));
    setZipStatusText('');
    setMode('form');
  };

  const handleCategoryChange = (nextCategoryId) => {
    setForm((prev) => ({
      ...prev,
      categoryId: nextCategoryId,
      subDomain: '',
      dsaMainFilter: '',
      dsaSubFilter: '',
      // Reset fields that don't belong to the newly chosen category layout
      demoUrl: nextCategoryId === 'personal-portfolio' ? prev.demoUrl : '',
      techStackText:
        nextCategoryId === 'personal-portfolio' ? prev.techStackText : '',
      galleryImages:
        nextCategoryId === 'resume-cv' || nextCategoryId === 'ai-products'
          ? prev.galleryImages
          : [],
      notesTotal: nextCategoryId === 'dsa-coding' ? prev.notesTotal : '',
      notesCategory: nextCategoryId === 'dsa-coding' ? prev.notesCategory : '',
      notesVisuals: nextCategoryId === 'dsa-coding' ? prev.notesVisuals : '',
      notesTopics: nextCategoryId === 'dsa-coding' ? prev.notesTopics : '',
      wgTotalQuestions: nextCategoryId === 'dsa-coding' ? prev.wgTotalQuestions : '',
      wgCategory: nextCategoryId === 'dsa-coding' ? prev.wgCategory : '',
      wgSolutions: nextCategoryId === 'dsa-coding' ? prev.wgSolutions : '',
      wgTopics: nextCategoryId === 'dsa-coding' ? prev.wgTopics : '',
    }));
  };

  const uploadSingleCompressedImage = async (file) => {
    const compressed = await compressProfileImageFile(file, {
      maxWidth: 1040,
      maxHeight: 780,
      targetBytes: 140 * 1024,
      maxHardBytes: 190 * 1024,
    });
    const res = await apiRequest(`${apiBasePath}/upload-image`, {
      method: 'POST',
      body: { dataUrl: compressed.dataUrl },
    });
    if (!res?.data?.imageUrl) {
      throw new Error('Image upload did not return a URL.');
    }
    return {
      imageUrl: res.data.imageUrl,
      storagePath: res.data.storagePath || '',
      sizeBytes: compressed.sizeBytes,
      format: compressed.format,
    };
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingImage(true);
    try {
      const uploaded = await uploadSingleCompressedImage(file);
      setForm((prev) => ({
        ...prev,
        imageUrl: uploaded.imageUrl,
        imageStoragePaths: Array.from(
          new Set([...prev.imageStoragePaths, uploaded.storagePath].filter(Boolean))
        ),
      }));
      showToast?.(
        `Thumbnail compressed & uploaded (${formatBytes(uploaded.sizeBytes)} ${uploaded.format})`
      );
    } catch (err) {
      showToast?.(err?.message || 'Could not upload thumbnail image.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleGalleryUpload = async (e) => {
    const picked = Array.from(e.target.files || []).filter(Boolean);
    e.target.value = '';
    if (picked.length === 0) return;

    const remainingSlots = Math.max(0, 3 - form.galleryImages.length);
    if (remainingSlots === 0) {
      showToast?.('Maximum 3 extra preview slides allowed.');
      return;
    }

    const batch = picked.slice(0, remainingSlots);
    setUploadingGallery(true);
    try {
      const uploadedUrls = [];
      const uploadedPaths = [];
      for (const file of batch) {
        const uploaded = await uploadSingleCompressedImage(file);
        uploadedUrls.push(uploaded.imageUrl);
        if (uploaded.storagePath) uploadedPaths.push(uploaded.storagePath);
      }
      setForm((prev) => ({
        ...prev,
        galleryImages: [...prev.galleryImages, ...uploadedUrls].slice(0, 3),
        imageStoragePaths: Array.from(
          new Set([...prev.imageStoragePaths, ...uploadedPaths])
        ),
      }));
      showToast?.(
        `${uploadedUrls.length} extra preview ${
          uploadedUrls.length === 1 ? 'image' : 'images'
        } compressed & uploaded`
      );
    } catch (err) {
      showToast?.(err?.message || 'Could not upload gallery images.');
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleRemoveGalleryImage = (idx) => {
    setForm((prev) => ({
      ...prev,
      galleryImages: prev.galleryImages.filter((_, i) => i !== idx),
    }));
  };

  const handleZipUpload = async (e) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const pickedFiles = Array.from(fileList);
    e.target.value = '';

    setUploadingZip(true);
    setZipStatusText('Compressing ZIP archive...');
    try {
      const pkg = await compressToZipPackage(pickedFiles);
      setZipStatusText(
        `Uploading ${pkg.fileName} (${formatBytes(pkg.compressedSize)})...`
      );

      const signRes = await apiRequest(`${apiBasePath}/zip-upload-url`, {
        method: 'POST',
        body: {
          fileName: pkg.fileName,
          sizeBytes: pkg.compressedSize,
        },
      });
      const signedUrl = signRes?.data?.signedUrl;
      const storagePath = signRes?.data?.storagePath;
      const safeFileName = signRes?.data?.fileName || pkg.fileName;
      if (!signedUrl || !storagePath) {
        throw new Error('Could not initialize private ZIP upload.');
      }

      const putRes = await fetch(signedUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/zip' },
        body: pkg.blob,
      });
      if (!putRes.ok) {
        throw new Error('ZIP upload failed. Please try again.');
      }

      setForm((prev) => ({
        ...prev,
        zipStoragePath: storagePath,
        zipFileName: safeFileName,
        zipSizeBytes: pkg.compressedSize,
        zipOriginalBytes: pkg.originalSize,
        zipSavedPct: pkg.savedPct,
      }));
      setZipStatusText('');
      showToast?.(
        pkg.savedPct > 0
          ? `ZIP compressed (${formatBytes(pkg.originalSize)} → ${formatBytes(
              pkg.compressedSize
            )}, ${pkg.savedPct}% smaller) & uploaded`
          : `ZIP uploaded (${formatBytes(pkg.compressedSize)})`
      );
    } catch (err) {
      setZipStatusText('');
      showToast?.(err?.message || 'Could not compress or upload ZIP file.');
    } finally {
      setUploadingZip(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.categoryId) {
      showToast?.('Step 1: Please choose a Category first.');
      return;
    }
    if (isDsa) {
      if (!form.dsaMainFilter || !form.dsaSubFilter) {
        showToast?.('Step 2: Please select a DSA Topic Group and Sub-Topic.');
        return;
      }
    } else if (!form.subDomain.trim()) {
      showToast?.('Step 2: Please choose a Sub-Domain.');
      return;
    }

    if (!form.title.trim() || !form.description.trim() || !form.format.trim()) {
      showToast?.('Please fill Title, Format, and Description.');
      return;
    }

    if (!form.imageUrl.trim()) {
      showToast?.('Please upload a cover thumbnail image.');
      return;
    }

    if (isPortfolio && form.demoUrl.trim() && !/^https?:\/\//i.test(form.demoUrl.trim())) {
      showToast?.('Live Preview URL must start with https:// or http://');
      return;
    }

    const price = Math.max(0, Number(form.price) || 0);
    if (price === 0 && !form.zipStoragePath) {
      showToast?.('Please upload a compressed ZIP file for this free item.');
      return;
    }

    const images = supportsGallery
      ? Array.from(
          new Set([form.imageUrl.trim(), ...form.galleryImages].filter(Boolean))
        ).slice(0, 4)
      : [form.imageUrl.trim()];

    const techStack = isPortfolio
      ? form.techStackText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 16)
      : [];

    const notesDetails =
      isDsa && form.dsaResourceType === 'notes'
        ? {
            totalNotes: form.notesTotal.trim(),
            notesCategory: form.notesCategory.trim(),
            visualsIncluded: form.notesVisuals.trim(),
            topicsCovered: form.notesTopics.trim(),
          }
        : null;

    const whatYouGet =
      isDsa && form.dsaResourceType === 'practice'
        ? {
            totalQuestions: form.wgTotalQuestions.trim(),
            questionCategory: form.wgCategory.trim(),
            solutionsAvailable: form.wgSolutions.trim(),
            topicsCovered: form.wgTopics.trim(),
          }
        : null;

    const payload = {
      categoryId: form.categoryId,
      subDomain: isDsa ? form.dsaSubFilter : form.subDomain.trim(),
      dsaMainFilter: isDsa ? form.dsaMainFilter : '',
      dsaSubFilter: isDsa ? form.dsaSubFilter : '',
      dsaResourceType: isDsa ? form.dsaResourceType : '',
      title: form.title.trim(),
      description: form.description.trim(),
      format: form.format.trim(),
      badge: form.badge.trim(),
      price,
      originalPrice:
        price > 0 && form.originalPrice.trim() !== ''
          ? Number(form.originalPrice)
          : null,
      imageUrl: form.imageUrl.trim(),
      images,
      imageStoragePaths: form.imageStoragePaths,
      demoUrl: isPortfolio ? form.demoUrl.trim() : '',
      downloadUrl: '',
      zipStoragePath: form.zipStoragePath || '',
      zipFileName: form.zipFileName || '',
      zipSizeBytes: form.zipStoragePath ? form.zipSizeBytes : null,
      techStack,
      notesDetails,
      whatYouGet,
      isPublished: Boolean(form.isPublished),
    };

    setSaving(true);
    try {
      const endpoint = editingId
        ? `${apiBasePath}/${encodeURIComponent(editingId)}`
        : apiBasePath;
      const method = editingId ? 'PUT' : 'POST';
      const res = await apiRequest(endpoint, { method, body: payload });
      showToast?.(
        res?.message || (editingId ? 'Template updated!' : 'Template added!')
      );
      setMode('list');
      setEditingId(null);
      setForm(createEmptyForm());
      await onReload?.();
      await onRefreshStoreProducts?.();
    } catch (err) {
      showToast?.(err?.message || 'Could not save template right now.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (productId) => {
    setDeletingId(productId);
    try {
      await apiRequest(`${apiBasePath}/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
      });
      setConfirmDeleteId(null);
      showToast?.('Template deleted');
      await onReload?.();
      await onRefreshStoreProducts?.();
    } catch (err) {
      showToast?.(err?.message || 'Could not delete template right now.');
    } finally {
      setDeletingId(null);
    }
  };

  const getCategoryName = (id) =>
    CATEGORIES.find((c) => c.id === id)?.name || id;

  const isBusyUploading = uploadingImage || uploadingGallery || uploadingZip;

  return (
    <main className="flex-1 bg-[#f7faf9] pb-16">
      {/* Classic Header Banner */}
      <div className="bg-white border-b border-[#e5eeee]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <BackButton onClick={goBack} label={backLabel} variant="box" />
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2f7572]">
              {isManagerMode ? (
                <Store className="w-3.5 h-3.5" />
              ) : (
                <Terminal className="w-3.5 h-3.5" />
              )}
              <span>{isManagerMode ? 'Manager Mode' : 'Dev Mode'}</span>
              <VerifiedBadge variant="staff" size="xs" />
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5cbdb9]">
                {isManagerMode
                  ? `FYVORA · Store Manager${currentUserName ? ` · ${currentUserName}` : ''}`
                  : 'FYVORA · Developer Portal'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                {isManagerMode
                  ? mode === 'form'
                    ? editingId
                      ? 'Edit My Store Item'
                      : 'Add Store Item'
                    : 'Store Manager Catalog'
                  : portalTab === 'ambassadors'
                    ? 'Student Ambassadors'
                    : portalTab === 'co-developers'
                      ? 'Co-Developers'
                      : portalTab === 'feedbacks'
                        ? 'Users Feedback'
                        : mode === 'form'
                          ? editingId
                            ? 'Edit Template'
                            : 'Add New Template'
                          : 'Template Manager'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isManagerMode
                  ? 'Add new items to any store category. You can only edit or delete items created by you.'
                  : portalTab === 'ambassadors'
                    ? 'Assign one Student Ambassador per college (via ScholarDB) to verify campus freelancers.'
                    : portalTab === 'co-developers'
                      ? 'Add Co-Developers who verify general user Government IDs and manage Store Managers.'
                      : portalTab === 'feedbacks'
                        ? 'Review ratings and feedback submitted by Fyvora users.'
                        : 'Upload compressed thumbnails and ZIP archives tailored to each category layout.'}
              </p>
            </div>

            {portalTab === 'templates' &&
              (mode === 'list' ? (
                <button
                  type="button"
                  onClick={openAddForm}
                  className="px-5 py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Template</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode('list');
                    setEditingId(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-[#cfe2df] hover:border-[#2f7572] bg-white text-sm font-medium text-slate-700 hover:text-[#2f7572] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Catalog</span>
                </button>
              ))}
          </div>

          {/* Portal Section Tabs (Developer Only) */}
          {!isManagerMode && (
            <div className="mt-5 flex flex-wrap gap-2 border-t border-[#edf3f2] pt-4">
              <button
                type="button"
                onClick={() => setPortalTab('templates')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 border transition-all cursor-pointer ${
                  portalTab === 'templates'
                    ? 'bg-[#2f7572] border-[#2f7572] text-white shadow-sm'
                    : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9] hover:text-[#2f7572]'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Store Templates</span>
              </button>
              <button
                type="button"
                onClick={() => setPortalTab('ambassadors')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 border transition-all cursor-pointer ${
                  portalTab === 'ambassadors'
                    ? 'bg-[#2f7572] border-[#2f7572] text-white shadow-sm'
                    : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9] hover:text-[#2f7572]'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>Add Student Ambassador</span>
              </button>
              <button
                type="button"
                onClick={() => setPortalTab('co-developers')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 border transition-all cursor-pointer ${
                  portalTab === 'co-developers'
                    ? 'bg-[#2f7572] border-[#2f7572] text-white shadow-sm'
                    : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9] hover:text-[#2f7572]'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>Co-Developers</span>
              </button>
              <button
                type="button"
                onClick={() => setPortalTab('feedbacks')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 border transition-all cursor-pointer ${
                  portalTab === 'feedbacks'
                    ? 'bg-[#2f7572] border-[#2f7572] text-white shadow-sm'
                    : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9] hover:text-[#2f7572]'
                }`}
              >
                <MessageSquareText className="w-4 h-4" />
                <span>See Users Feedback</span>
              </button>
            </div>
          )}

          {/* Summary Stat Strip */}
          {portalTab === 'templates' && mode === 'list' && (
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(isManagerMode
                ? [
                    { label: 'My Items', value: stats.myItems },
                    { label: 'All Store Items', value: stats.total },
                    { label: 'Published', value: stats.published },
                    { label: 'Free Items', value: stats.freeCount },
                  ]
                : [
                    { label: 'Total Templates', value: stats.total },
                    { label: 'Published', value: stats.published },
                    { label: 'Drafts', value: stats.drafts },
                    { label: 'Free Items', value: stats.freeCount },
                  ]
              ).map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-[#e5eeee] bg-[#fafdfd] px-4 py-3"
                >
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    {stat.label}
                  </p>
                  <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {!isManagerMode && portalTab === 'ambassadors' ? (
          <AmbassadorManagerTab showToast={showToast} />
        ) : !isManagerMode && portalTab === 'co-developers' ? (
          <CoDevelopersTab showToast={showToast} />
        ) : !isManagerMode && portalTab === 'feedbacks' ? (
          <UserFeedbacksTab showToast={showToast} />
        ) : mode === 'list' ? (
          <div className="space-y-5">
            {isManagerMode && (
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: `All Store Items (${stats.total})` },
                  { id: 'mine', label: `My Editable Items (${stats.myItems})` },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOwnershipFilter(opt.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      ownershipFilter === opt.id
                        ? 'bg-[#1f4f4d] border-[#1f4f4d] text-white'
                        : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
            {/* Category Filter Tabs + Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilterCategory('all')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    filterCategory === 'all'
                      ? 'bg-[#2f7572] border-[#2f7572] text-white'
                      : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9]'
                  }`}
                >
                  All ({products.length})
                </button>
                {CATEGORIES.map((cat) => {
                  const cnt = products.filter((p) => p.categoryId === cat.id).length;
                  const active = filterCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFilterCategory(cat.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2f7572] border-[#2f7572] text-white'
                          : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9]'
                      }`}
                    >
                      {cat.name} ({cnt})
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full md:w-64 shrink-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search templates..."
                  className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-[#dceae8] bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572]"
                />
              </div>
            </div>

            {loading ? (
              <div className="bg-white border border-[#dceae8] rounded-2xl p-12 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#2f7572] mx-auto" />
                <p className="text-sm text-slate-500 mt-3">Loading catalog...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white border border-[#dceae8] rounded-2xl px-6 py-14 text-center space-y-4">
                <div className="mx-auto w-12 h-12 rounded-xl bg-[#ebf6f5] border border-[#cde4e1] text-[#2f7572] flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-slate-900">
                    No templates in this view yet
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Click &ldquo;Add Template&rdquo; to publish your first item with a compressed thumbnail and ZIP file.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddForm}
                  className="px-5 py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Template</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredProducts.map((item) => {
                  const isFree = Number(item.price) === 0;
                  const isConfirming = confirmDeleteId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-[#dceae8] hover:border-[#b9d4d0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                    >
                      <div className="flex items-start sm:items-center gap-4 min-w-0">
                        <div
                          className={`w-24 aspect-[4/3] rounded-lg border border-[#e5eeee] overflow-hidden shrink-0 ${
                            item.categoryId === 'dsa-coding'
                              ? 'bg-white p-1'
                              : 'bg-[#f8fbfb]'
                          }`}
                        >
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-cover object-top rounded-sm"
                          />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[10px] font-semibold text-[#2f7572]">
                              {getCategoryName(item.categoryId)}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200 text-[10px] font-medium text-slate-600">
                              {item.subDomain}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                item.isPublished !== false
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {item.isPublished !== false ? 'Published' : 'Draft'}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                item.hasZip
                                  ? 'bg-[#ebf6f5] text-[#2f7572] border-[#cde4e1]'
                                  : 'bg-rose-50 text-rose-600 border-rose-200'
                              }`}
                            >
                              <FileArchive className="w-3 h-3" />
                              <span>
                                {item.hasZip
                                  ? item.zipSizeBytes
                                    ? `ZIP (${formatBytes(item.zipSizeBytes)})`
                                    : 'ZIP Ready'
                                  : 'No ZIP'}
                              </span>
                            </span>
                            {item.ownerName && (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                  isManagerMode && item.canEdit
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {isManagerMode && !item.canEdit && (
                                  <Lock className="w-2.5 h-2.5" />
                                )}
                                <span>
                                  {isManagerMode && item.canEdit
                                    ? 'Created by You'
                                    : `By ${item.ownerName}${
                                        item.ownerIsDeveloper ? ' (Dev)' : ''
                                      }`}
                                </span>
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 line-clamp-1">
                            {item.title}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {item.format} ·{' '}
                            <span className="font-semibold text-slate-800">
                              {isFree ? 'Free' : `₹${item.price}`}
                            </span>
                            {!isFree && item.originalPrice > item.price && (
                              <span className="ml-1.5 text-slate-400 line-through">
                                ₹{item.originalPrice}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#edf4f3]">
                        {isManagerMode && item.canEdit !== true ? (
                          <span className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-500 inline-flex items-center gap-1.5">
                            <Lock className="w-3 h-3" />
                            <span>View Only</span>
                          </span>
                        ) : isConfirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-3 py-1.5 rounded-lg border border-[#d5e3e1] text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === item.id}
                              onClick={() => handleDelete(item.id)}
                              className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                            >
                              {deletingId === item.id && (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              )}
                              <span>Confirm Delete</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditForm(item)}
                              className="px-3.5 py-2 rounded-lg border border-[#cfe2df] hover:border-[#2f7572] bg-white hover:bg-[#f4fbfa] text-xs font-semibold text-[#2f7572] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="px-3.5 py-2 rounded-lg border border-rose-200 hover:bg-rose-50 bg-white text-xs font-semibold text-rose-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Category-Tailored Classic Form + Sticky Live Demo Card */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-8 bg-white border border-[#dceae8] rounded-2xl p-5 sm:p-7 space-y-7 shadow-[0_6px_22px_-16px_rgba(15,23,42,0.14)]"
            >
              {/* STEP 1: Choose Category */}
              <div className="space-y-3">
                <div className="pb-2 border-b border-[#edf3f2]">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2f7572]">
                    Step 1 (Required)
                  </p>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    Choose Category
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CATEGORIES.map((cat) => {
                    const selected = form.categoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategoryChange(cat.id)}
                        className={`text-left rounded-xl border px-4 py-3 transition-all cursor-pointer ${
                          selected
                            ? 'border-[#2f7572] bg-[#ebf6f5] ring-2 ring-[#2f7572]/10'
                            : 'border-[#dceae8] bg-white hover:border-[#5cbdb9]'
                        }`}
                      >
                        <p
                          className={`text-sm font-bold ${
                            selected ? 'text-[#2f7572]' : 'text-slate-900'
                          }`}
                        >
                          {cat.name}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                          {cat.id === 'personal-portfolio'
                            ? 'Website template · Live Preview & Tech Stack'
                            : cat.id === 'dsa-coding'
                              ? 'Sheet / Notes · Breakdown Table & ZIP'
                              : cat.id === 'ai-products'
                                ? 'LLM / GenAI / Automation · Gallery & ZIP'
                                : 'Multi-slide gallery · Thumbnail & ZIP'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* STEP 2: Choose Sub-Domain */}
              <div className="space-y-3">
                <div className="pb-2 border-b border-[#edf3f2]">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2f7572]">
                    Step 2 (Required)
                  </p>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    Choose Sub-Domain
                  </h2>
                </div>

                {!form.categoryId ? (
                  <p className="text-xs text-slate-500 bg-[#fafdfd] border border-dashed border-[#cfe2df] rounded-lg px-4 py-3">
                    Select a category above first to unlock only the fields shown on that page.
                  </p>
                ) : isDsa ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={labelClass}>Topic Group *</label>
                      <select
                        value={form.dsaMainFilter}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            dsaMainFilter: e.target.value,
                            dsaSubFilter: '',
                          }))
                        }
                        className={inputClass}
                      >
                        <option value="">Choose group...</option>
                        {DSA_FILTER_GROUPS.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Sub-Topic *</label>
                      <select
                        disabled={!activeDsaGroup}
                        value={form.dsaSubFilter}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            dsaSubFilter: e.target.value,
                            subDomain: e.target.value,
                          }))
                        }
                        className={inputClass}
                      >
                        <option value="">Choose sub-topic...</option>
                        {(activeDsaGroup?.subs || []).map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Resource Type *</label>
                      <select
                        value={form.dsaResourceType}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            dsaResourceType: e.target.value,
                          }))
                        }
                        className={inputClass}
                      >
                        <option value="practice">Practice Questions</option>
                        <option value="notes">Notes</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(SUB_DOMAIN_PRESETS[form.categoryId] || []).map((sub) => {
                      const active = form.subDomain === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({ ...prev, subDomain: sub.id }))
                          }
                          className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#2f7572] border-[#2f7572] text-white'
                              : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9]'
                          }`}
                        >
                          {sub.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Category-Specific Fields (Shown Once Category Is Selected) */}
              {form.categoryId && (
                <>
                  {/* Basic Frontend Details */}
                  <div className="space-y-4">
                    <div className="pb-2 border-b border-[#edf3f2]">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2f7572]">
                        Step 3 · Content & Pricing
                      </p>
                      <h2 className="text-sm sm:text-base font-bold text-slate-900">
                        {getCategoryName(form.categoryId)} Details
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Title *</label>
                        <input
                          type="text"
                          required
                          value={form.title}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, title: e.target.value }))
                          }
                          placeholder={
                            isDsa
                              ? 'e.g. Arrays & Hashing Handwritten Notes'
                              : isPortfolio
                                ? 'e.g. Minimal Developer Portfolio Template'
                                : 'e.g. Modern Placement Presentation Deck'
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Format *</label>
                        <input
                          type="text"
                          required
                          value={form.format}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, format: e.target.value }))
                          }
                          placeholder={
                            FORMAT_PLACEHOLDER[form.categoryId] || 'e.g. PDF / ZIP'
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Badge Label</label>
                        <input
                          type="text"
                          value={form.badge}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, badge: e.target.value }))
                          }
                          placeholder={isFreePrice ? 'FREE' : 'NEW, POPULAR'}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          Price (₹ — 0 for Free) *
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="1"
                          required
                          value={form.price}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, price: e.target.value }))
                          }
                          className={inputClass}
                        />
                      </div>

                      {!isFreePrice && (
                        <div>
                          <label className={labelClass}>
                            Original Price (₹, optional)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="1"
                            value={form.originalPrice}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                originalPrice: e.target.value,
                              }))
                            }
                            placeholder="Shows strikethrough discount"
                            className={inputClass}
                          />
                        </div>
                      )}

                      {/* Live Preview URL — ONLY for Personal Portfolio websites */}
                      {isPortfolio && (
                        <div className="sm:col-span-2">
                          <label className={labelClass}>
                            Live Website Preview URL (Portfolio sites only)
                          </label>
                          <input
                            type="url"
                            value={form.demoUrl}
                            onChange={(e) =>
                              setForm((p) => ({ ...p, demoUrl: e.target.value }))
                            }
                            placeholder="https://my-portfolio-demo.vercel.app"
                            className={inputClass}
                          />
                        </div>
                      )}
                    </div>

                    {/* Portfolio Tech Stack — ONLY for Personal Portfolio */}
                    {isPortfolio && (
                      <div>
                        <label className={labelClass}>
                          Technology Stack Used (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={form.techStackText}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              techStackText: e.target.value,
                            }))
                          }
                          placeholder="Next.js, Tailwind CSS, Framer Motion, Lucide"
                          className={inputClass}
                        />
                      </div>
                    )}

                    {/* Cover Thumbnail Upload (Compressed WebP/JPG) */}
                    <div className="space-y-2.5 pt-2 border-t border-[#edf3f2]">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Cover Thumbnail (4:3, crisp WebP ~140 KB) *
                          </label>
                          <p className="text-[11px] text-slate-500">
                            Shown on the store card and top of the details page.
                          </p>
                        </div>
                        <input
                          ref={imageInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleCoverUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploadingImage}
                          onClick={() => imageInputRef.current?.click()}
                          className="px-4 py-2 rounded-lg bg-[#ebf6f5] hover:bg-[#dcefed] border border-[#cde4e1] text-[#2f7572] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
                        >
                          {uploadingImage ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Upload className="w-4 h-4" />
                          )}
                          <span>
                            {uploadingImage
                              ? 'Compressing...'
                              : form.imageUrl
                                ? 'Replace Thumbnail'
                                : 'Upload Thumbnail'}
                          </span>
                        </button>
                      </div>

                      {form.imageUrl && (
                        <div className="flex items-center gap-3 p-2.5 rounded-xl border border-[#dceae8] bg-[#fafdfd]">
                          <div
                            className={`w-24 aspect-[4/3] rounded-lg overflow-hidden border border-[#e5eeee] shrink-0 ${
                              isDsa ? 'bg-white p-1' : ''
                            }`}
                          >
                            <img
                              src={form.imageUrl}
                              alt="Uploaded thumbnail"
                              className="w-full h-full object-cover object-top rounded-sm"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Thumbnail uploaded</span>
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                              Compressed & stored on Supabase Storage.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({ ...p, imageUrl: '' }))
                            }
                            aria-label="Remove thumbnail"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Extra Preview Slides — for GD Templates & AI Products */}
                    {supportsGallery && (
                      <div className="space-y-2.5 pt-2 border-t border-[#edf3f2]">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              Extra Preview Slides (optional, max 3)
                            </label>
                            <p className="text-[11px] text-slate-500">
                              Adds swipeable preview images inside the details page.
                            </p>
                          </div>
                          <input
                            ref={galleryInputRef}
                            type="file"
                            multiple
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleGalleryUpload}
                            className="hidden"
                          />
                          <button
                            type="button"
                            disabled={
                              uploadingGallery || form.galleryImages.length >= 3
                            }
                            onClick={() => galleryInputRef.current?.click()}
                            className="px-3.5 py-2 rounded-lg border border-[#cfe2df] hover:border-[#2f7572] bg-white text-[#2f7572] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                          >
                            {uploadingGallery ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <ImagePlus className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {uploadingGallery ? 'Uploading...' : 'Add Slides'}
                            </span>
                          </button>
                        </div>

                        {form.galleryImages.length > 0 && (
                          <div className="grid grid-cols-3 gap-2.5">
                            {form.galleryImages.map((url, idx) => (
                              <div
                                key={`${url}-${idx}`}
                                className="relative aspect-[4/3] rounded-lg border border-[#dceae8] overflow-hidden bg-[#f8fbfb]"
                              >
                                <img
                                  src={url}
                                  alt={`Extra preview ${idx + 1}`}
                                  className="w-full h-full object-cover object-top"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemoveGalleryImage(idx)}
                                  aria-label={`Remove preview slide ${idx + 1}`}
                                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/95 border border-slate-200 text-slate-600 hover:text-rose-600 inline-flex items-center justify-center shadow-sm cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Direct Compressed ZIP Upload (All 4 Categories) */}
                    <div className="space-y-2.5 pt-2 border-t border-[#edf3f2]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Downloadable ZIP Package (auto-compressed, max 25 MB){' '}
                            {isFreePrice ? '*' : '(optional)'}
                          </label>
                          <p className="text-[11px] text-slate-500">
                            Pick a <strong>.zip</strong> file (re-compressed safely) or multiple PDF/PPT/design files (auto-packed into a compressed ZIP). Free items download directly from the product page and are saved to My Product.
                          </p>
                        </div>

                        <input
                          ref={zipInputRef}
                          type="file"
                          multiple
                          onChange={handleZipUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploadingZip}
                          onClick={() => zipInputRef.current?.click()}
                          className="px-4 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
                        >
                          {uploadingZip ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <FileArchive className="w-4 h-4" />
                          )}
                          <span>
                            {uploadingZip
                              ? 'Processing...'
                              : form.zipStoragePath
                                ? 'Replace ZIP'
                                : 'Upload ZIP / Files'}
                          </span>
                        </button>
                      </div>

                      {uploadingZip && zipStatusText && (
                        <div className="px-3.5 py-2.5 rounded-lg border border-[#cde4e1] bg-[#ebf6f5] text-xs font-medium text-[#2f7572] flex items-center gap-2">
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          <span>{zipStatusText}</span>
                        </div>
                      )}

                      {!uploadingZip && form.zipStoragePath && (
                        <div className="flex items-center gap-3 p-3 rounded-xl border border-[#cde4e1] bg-[#f4fbfa]">
                          <div className="w-10 h-10 rounded-lg bg-white border border-[#dceae8] text-[#2f7572] flex items-center justify-center shrink-0">
                            <FileArchive className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {form.zipFileName || 'resource.zip'}
                            </p>
                            <p className="text-[11px] text-emerald-700 font-medium">
                              Ready to download
                              {form.zipSizeBytes
                                ? ` · ${formatBytes(form.zipSizeBytes)}`
                                : ''}
                              {form.zipSavedPct > 0 && form.zipOriginalBytes
                                ? ` (compressed from ${formatBytes(
                                    form.zipOriginalBytes
                                  )}, -${form.zipSavedPct}%)`
                                : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                zipStoragePath: '',
                                zipFileName: '',
                                zipSizeBytes: null,
                                zipOriginalBytes: null,
                                zipSavedPct: 0,
                              }))
                            }
                            aria-label="Remove ZIP file"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Description */}
                    <div>
                      <label className={labelClass}>Description *</label>
                      <textarea
                        rows={4}
                        required
                        value={form.description}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            description: e.target.value,
                          }))
                        }
                        placeholder="Describe clearly what is inside the ZIP archive..."
                        className={`${inputClass} resize-y`}
                      />
                    </div>
                  </div>

                  {/* DSA Notes Breakdown Table */}
                  {isDsa && form.dsaResourceType === 'notes' && (
                    <div className="space-y-3 pt-2 border-t border-[#edf3f2]">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#2f7572]">
                        Notes Breakdown Table (Shown on Details Page)
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>Notes Volume</label>
                          <input
                            type="text"
                            value={form.notesTotal}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                notesTotal: e.target.value,
                              }))
                            }
                            placeholder="e.g. 68 Handwritten PDF Pages"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Notes Category</label>
                          <input
                            type="text"
                            value={form.notesCategory}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                notesCategory: e.target.value,
                              }))
                            }
                            placeholder="e.g. React Hooks & Architecture"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Visuals & Code</label>
                          <input
                            type="text"
                            value={form.notesVisuals}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                notesVisuals: e.target.value,
                              }))
                            }
                            placeholder="e.g. Diagrams + annotated snippets"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Topics Covered</label>
                          <input
                            type="text"
                            value={form.notesTopics}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                notesTopics: e.target.value,
                              }))
                            }
                            placeholder="State, Effects, Routing, Perf..."
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* DSA Practice Questions Table */}
                  {isDsa && form.dsaResourceType === 'practice' && (
                    <div className="space-y-3 pt-2 border-t border-[#edf3f2]">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#2f7572]">
                        What You Will Get Table (Shown on Details Page)
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>Total Questions</label>
                          <input
                            type="text"
                            value={form.wgTotalQuestions}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                wgTotalQuestions: e.target.value,
                              }))
                            }
                            placeholder="e.g. 150 Curated Problems"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Question Category</label>
                          <input
                            type="text"
                            value={form.wgCategory}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                wgCategory: e.target.value,
                              }))
                            }
                            placeholder="e.g. Easy, Medium & Hard"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Solutions Status</label>
                          <input
                            type="text"
                            value={form.wgSolutions}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                wgSolutions: e.target.value,
                              }))
                            }
                            placeholder="e.g. Yes — Step-by-step explanations"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Inside This PDF</label>
                          <input
                            type="text"
                            value={form.wgTopics}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                wgTopics: e.target.value,
                              }))
                            }
                            placeholder="Arrays, Trees, Graphs, DP..."
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Visibility + Actions */}
                  <div className="pt-4 border-t border-[#edf3f2] flex flex-wrap items-center justify-between gap-4">
                    <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.isPublished}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            isPublished: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-[#2f7572] rounded"
                      />
                      <span>Published (visible live on storefront)</span>
                    </label>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMode('list');
                          setEditingId(null);
                        }}
                        className="px-4 py-2.5 rounded-lg border border-[#d5e3e1] bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving || isBusyUploading}
                        className="px-6 py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>
                          {editingId ? 'Save Changes' : 'Publish Template'}
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </form>

            {/* Sticky Live Store Card Demo */}
            <aside className="lg:col-span-4 lg:sticky lg:top-8">
              <div className="bg-white border border-[#dceae8] rounded-2xl p-5 shadow-[0_6px_22px_-16px_rgba(15,23,42,0.14)]">
                <LiveDemoProductCard form={form} />
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
