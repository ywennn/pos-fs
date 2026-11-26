import Joi from "joi";

export const createProductSchema = Joi.object({
  name: Joi.string().max(120).required(),
  categoryId: Joi.string().uuid().required(),
  subcategoryId: Joi.string().uuid().allow(null).optional(),
  sku: Joi.string().max(50).allow("", null).optional(),
  costPrice: Joi.number().integer().min(0).default(0).optional(),
  isFeatured: Joi.boolean().default(false).optional(),
  shortDescription: Joi.string().max(255).allow("", null).optional(),
  description: Joi.string().allow("", null).optional(),
  price: Joi.number().integer().min(0).required(),
  imageUrl: Joi.string().uri().allow("", null).optional(),
  isAvailable: Joi.boolean().optional(),
  isActive: Joi.boolean().optional(),
  sortOrder: Joi.number().integer().optional(),
});

export const updateProductSchema = Joi.object({
  name: Joi.string().max(120).optional(),
  categoryId: Joi.string().uuid().optional(),
  subcategoryId: Joi.string().uuid().allow(null).optional(),
  sku: Joi.string().max(50).allow("", null).optional(),
  costPrice: Joi.number().integer().min(0).optional(),
  isFeatured: Joi.boolean().optional(),
  shortDescription: Joi.string().max(255).allow("", null).optional(),
  description: Joi.string().allow("", null).optional(),
  price: Joi.number().integer().min(0).optional(),
  imageUrl: Joi.string().uri().allow("", null).optional(),
  isAvailable: Joi.boolean().optional(),
  isActive: Joi.boolean().optional(),
  sortOrder: Joi.number().integer().optional(),
});

export const createProductImageSchema = Joi.object({
  imageUrl: Joi.string().uri().required(),
  storagePath: Joi.string().allow("", null).optional(),
  type: Joi.string()
    .valid("POSTER", "GALLERY", "BANNER", "THUMBNAIL")
    .default("GALLERY")
    .optional(),
  caption: Joi.string().max(150).allow("", null).optional(),
  isPrimary: Joi.boolean().default(false).optional(),
  sortOrder: Joi.number().integer().default(0).optional(),
});

export const updateProductImageSchema = Joi.object({
  type: Joi.string()
    .valid("POSTER", "GALLERY", "BANNER", "THUMBNAIL")
    .optional(),
  caption: Joi.string().max(150).allow("", null).optional(),
  isPrimary: Joi.boolean().optional(),
  sortOrder: Joi.number().integer().optional(),
});
