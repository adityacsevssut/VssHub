import { ProductModel, UserProductModel } from '../models/index.js';
import { serializeProduct } from '../models/product.model.js';
import {
  CACHE_TTL,
  cacheGetOrSet,
  cacheInvalidatePrefix,
} from '../services/cache.service.js';
import {
  createSignedProductZipDownloadUrl,
  createSignedProductZipUploadUrl,
  deleteFreelancerAvatarObject,
  deletePrivateStorageObject,
  uploadProductImage,
} from '../services/storage.service.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listPublishedProducts = asyncHandler(async (req, res) => {
  const category = req.query.category || null;
  const limit = req.query.limit ?? 10;
  const offset = req.query.offset ?? 0;
  const cacheKey = `products:list:${category || 'all'}:${limit}:${offset}`;

  const { value: data, status } = await cacheGetOrSet(
    cacheKey,
    CACHE_TTL.PRODUCTS_LIST,
    async () => {
      const { rows, total, counts, limit: safeLimit, offset: safeOffset } =
        await ProductModel.listPublished({
          categoryId: category,
          limit,
          offset,
        });
      return {
        products: rows.map((r) => serializeProduct(r)),
        counts,
        pagination: {
          total,
          limit: safeLimit,
          offset: safeOffset,
          hasMore: safeOffset + rows.length < total,
        },
      };
    }
  );

  res.set('X-Cache', status);
  sendSuccess(res, {
    message: 'Products loaded',
    data,
  });
});

export const getPublishedProductById = asyncHandler(async (req, res) => {
  const productId = req.params.productId;
  const { value: product, status } = await cacheGetOrSet(
    `products:item:${productId}`,
    CACHE_TTL.PRODUCT_DETAIL,
    async () => {
      const row = await ProductModel.findById(productId, {
        includeDrafts: false,
      });
      return row ? serializeProduct(row) : null;
    }
  );

  if (!product) {
    throw new AppError('Template not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  res.set('X-Cache', status);
  sendSuccess(res, {
    message: 'Product loaded',
    data: { product },
  });
});

export const listDevProducts = asyncHandler(async (req, res) => {
  const rows = await ProductModel.listAll({
    categoryId: req.query.category || null,
  });
  sendSuccess(res, {
    message: 'Developer catalog loaded',
    data: {
      products: rows.map((r) =>
        serializeProduct(r, {
          includePrivate: true,
          viewerUserId: req.user.id,
          viewerIsDeveloper: true,
        })
      ),
    },
  });
});

export const createDevProduct = asyncHandler(async (req, res) => {
  const created = await ProductModel.create(req.user.id, req.body);
  await cacheInvalidatePrefix('products:');
  sendSuccess(res, {
    statusCode: 201,
    message: 'Template added successfully',
    data: {
      product: serializeProduct(created, {
        includePrivate: true,
        viewerUserId: req.user.id,
        viewerIsDeveloper: true,
      }),
    },
  });
});

export const updateDevProduct = asyncHandler(async (req, res) => {
  const existing = await ProductModel.findById(req.params.productId, {
    includeDrafts: true,
  });
  if (!existing) {
    throw new AppError('Template not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  const updated = await ProductModel.update(req.params.productId, req.body);
  if (!updated) {
    throw new AppError('Template not found.', 404, 'PRODUCT_NOT_FOUND');
  }

  // Clean up replaced private ZIP file if developer swapped or removed it
  const oldZip = existing.zip_storage_path || '';
  const newZip = updated.zip_storage_path || '';
  if (oldZip && oldZip !== newZip) {
    await deletePrivateStorageObject(oldZip);
  }
  await cacheInvalidatePrefix('products:');

  sendSuccess(res, {
    message: 'Template updated successfully',
    data: {
      product: serializeProduct(updated, {
        includePrivate: true,
        viewerUserId: req.user.id,
        viewerIsDeveloper: true,
      }),
    },
  });
});

export const deleteDevProduct = asyncHandler(async (req, res) => {
  const deleted = await ProductModel.deleteById(req.params.productId);
  if (!deleted) {
    throw new AppError('Template not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  const paths = Array.isArray(deleted.image_storage_paths)
    ? deleted.image_storage_paths
    : [];
  for (const storagePath of paths) {
    await deleteFreelancerAvatarObject(storagePath);
  }
  if (deleted.zip_storage_path) {
    await deletePrivateStorageObject(deleted.zip_storage_path);
  }
  await cacheInvalidatePrefix('products:');
  sendSuccess(res, {
    message: 'Template deleted successfully',
    data: { id: deleted.id },
  });
});

export const createDevZipUploadUrl = asyncHandler(async (req, res) => {
  const result = await createSignedProductZipUploadUrl({
    userId: req.user.id,
    fileName: req.body.fileName,
    sizeBytes: req.body.sizeBytes,
  });
  sendSuccess(res, {
    message: 'ZIP upload link created',
    data: result,
  });
});

export const uploadDevProductImage = asyncHandler(async (req, res) => {
  const uploaded = await uploadProductImage({
    userId: req.user.id,
    dataUrl: req.body.dataUrl,
  });
  sendSuccess(res, {
    statusCode: 201,
    message: 'Product image uploaded',
    data: {
      imageUrl: uploaded.imageUrl,
      storagePath: uploaded.storagePath,
      sizeBytes: uploaded.sizeBytes,
      mimeType: uploaded.mimeType,
    },
  });
});

/* ==================== STORE MANAGER SCOPED ENDPOINTS ==================== */

export const listManagerProducts = asyncHandler(async (req, res) => {
  const rows = await ProductModel.listAll({
    categoryId: req.query.category || null,
  });
  sendSuccess(res, {
    message: 'Manager catalog loaded',
    data: {
      products: rows.map((r) =>
        serializeProduct(r, {
          includePrivate: true,
          viewerUserId: req.user.id,
          viewerIsDeveloper: false,
        })
      ),
    },
  });
});

export const createManagerProduct = asyncHandler(async (req, res) => {
  const created = await ProductModel.create(req.user.id, req.body);
  await cacheInvalidatePrefix('products:');
  sendSuccess(res, {
    statusCode: 201,
    message: 'Store item added successfully',
    data: {
      product: serializeProduct(created, {
        includePrivate: true,
        viewerUserId: req.user.id,
        viewerIsDeveloper: false,
      }),
    },
  });
});

export const updateManagerProduct = asyncHandler(async (req, res) => {
  const existing = await ProductModel.findById(req.params.productId, {
    includeDrafts: true,
  });
  if (!existing) {
    throw new AppError('Template not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  if (!existing.created_by || existing.created_by !== req.user.id) {
    throw new AppError(
      'You can only edit store items that you created.',
      403,
      'OWNERSHIP_REQUIRED'
    );
  }

  const updated = await ProductModel.update(req.params.productId, req.body);
  if (!updated) {
    throw new AppError('Template not found.', 404, 'PRODUCT_NOT_FOUND');
  }

  const oldZip = existing.zip_storage_path || '';
  const newZip = updated.zip_storage_path || '';
  if (oldZip && oldZip !== newZip) {
    await deletePrivateStorageObject(oldZip);
  }
  await cacheInvalidatePrefix('products:');

  sendSuccess(res, {
    message: 'Store item updated successfully',
    data: {
      product: serializeProduct(updated, {
        includePrivate: true,
        viewerUserId: req.user.id,
        viewerIsDeveloper: false,
      }),
    },
  });
});

export const deleteManagerProduct = asyncHandler(async (req, res) => {
  const existing = await ProductModel.findById(req.params.productId, {
    includeDrafts: true,
  });
  if (!existing) {
    throw new AppError('Template not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  if (!existing.created_by || existing.created_by !== req.user.id) {
    throw new AppError(
      'You can only delete store items that you created.',
      403,
      'OWNERSHIP_REQUIRED'
    );
  }

  const deleted = await ProductModel.deleteById(req.params.productId);
  if (!deleted) {
    throw new AppError('Template not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  const paths = Array.isArray(deleted.image_storage_paths)
    ? deleted.image_storage_paths
    : [];
  for (const storagePath of paths) {
    await deleteFreelancerAvatarObject(storagePath);
  }
  if (deleted.zip_storage_path) {
    await deletePrivateStorageObject(deleted.zip_storage_path);
  }
  await cacheInvalidatePrefix('products:');

  sendSuccess(res, {
    message: 'Store item deleted successfully',
    data: { id: deleted.id },
  });
});

export const downloadFreeProductFile = asyncHandler(async (req, res) => {
  const product = await ProductModel.findById(req.params.productId, {
    includeDrafts: false,
  });
  if (!product) {
    throw new AppError('Template not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  if (Number(product.price) !== 0) {
    throw new AppError(
      'This template is paid. Add it to your cart and complete checkout to download.',
      403,
      'PAYMENT_REQUIRED'
    );
  }
  if (!product.zip_storage_path) {
    throw new AppError(
      'The ZIP file for this resource has not been uploaded yet.',
      404,
      'ZIP_NOT_AVAILABLE'
    );
  }

  const signed = await createSignedProductZipDownloadUrl({
    storagePath: product.zip_storage_path,
    fileName: product.zip_file_name || `${product.title || 'fyvora-resource'}.zip`,
    expiresIn: 600,
  });

  // Record free download in user's My Product library automatically (no cart required)
  const libraryItems = await UserProductModel.recordFreeDownload(
    req.user.id,
    product.id
  );

  sendSuccess(res, {
    message: 'Download link ready — saved to My Product',
    data: {
      downloadUrl: signed.downloadUrl,
      fileName: signed.fileName,
      expiresIn: signed.expiresIn,
      zipSizeBytes:
        product.zip_size_bytes !== null && product.zip_size_bytes !== undefined
          ? Number(product.zip_size_bytes)
          : null,
      libraryItems,
    },
  });
});
