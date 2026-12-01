// src/services/apis.ts
import { api, RequestOptions } from "./genericService";
import { category, categorySave, subCategory, supplier, supplierAdd } from "./endpoints";

type Params = RequestOptions["params"];
type Id = string | number;

/* ---------------- Suppliers ---------------- */
export const getSuppliersApi = (tranId: Id, params?: Params, signal?: AbortSignal) =>
  api.get(supplier.replace("{tranId}", String(tranId)), { params, signal });

export const addSupplierApi = (tranId: Id, body: unknown, params?: Params) =>
  api.post(supplierAdd.replace("{tranId}", String(tranId)), body, { params });

/* ---------------- Material categories ---------------- */
export const getCategoriesApi = (tranId: Id, params?: Params, signal?: AbortSignal) =>
  api.get(category.replace("{tranId}", String(tranId)), { params, signal });

export const saveCategoryApi = (tranId: Id, body: unknown, params?: Params) =>
  api.post(categorySave.replace("{tranId}", String(tranId)), body, { params });

/* ---------------- Material sub-categories ---------------- */
export const getSubCategoriesApi = (tranId: Id, params?: Params, signal?: AbortSignal) =>
  api.get(subCategory.replace("{tranId}", String(tranId)), { params, signal });

export const addSubCategoryApi = (tranId: Id, body: unknown) =>
  api.post(subCategory.replace("{tranId}", String(tranId)), body);