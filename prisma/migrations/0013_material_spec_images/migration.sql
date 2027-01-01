-- Add MATERIAL_SPEC to AttachmentEntityType for Material List product images
ALTER TYPE "AttachmentEntityType" ADD VALUE IF NOT EXISTS 'MATERIAL_SPEC';
