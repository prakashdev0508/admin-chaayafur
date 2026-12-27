import { getProduct, listProducts } from "@/services/products.service";

function normalizeName(value: string) {
  return value.trim().toLowerCase();
}

function cleanHsn(value: string | null | undefined) {
  const hsn = value?.trim() ?? "";
  return hsn || undefined;
}

/** Look up HSN from a catalog product id. */
export async function lookupCatalogHsnByProductId(
  productId: number,
): Promise<string | undefined> {
  try {
    const product = await getProduct(productId);
    return cleanHsn(product.hsnCode);
  } catch {
    return undefined;
  }
}

/** Exact catalog name match — used when staff type a product that already exists. */
export async function lookupCatalogHsnByName(
  name: string,
): Promise<string | undefined> {
  const query = name.trim();
  if (query.length < 2) return undefined;

  try {
    const result = await listProducts({
      name: query,
      limit: 10,
      page: 1,
      isActive: true,
    });
    const needle = normalizeName(query);
    const match = result.items.find(
      (product) => normalizeName(product.name) === needle,
    );
    return cleanHsn(match?.hsnCode);
  } catch {
    return undefined;
  }
}
