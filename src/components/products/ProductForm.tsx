import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layers, Package, Search, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { MultiSelect } from "@/components/ui/multi-select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchAdminCategoriesTree } from "@/services/categories.service";
import { ProductFaqEditor } from "@/components/products/ProductFaqEditor";
import { ProductImageUploader } from "@/components/products/ProductImageUploader";
import { ProductOptionGroupsEditor } from "@/components/products/ProductOptionGroupsEditor";
import { RichTextEditor } from "@/components/shared/RichTextEditor";
import { queryKeys } from "@/lib/query-keys";
import { formatCurrency } from "@/lib/format";
import { parseMoney } from "@/lib/customization-pricing";
import {
  MAX_PRODUCT_CUSTOMIZATION_OPTIONS,
  maxCustomizationFormPrices,
  validateProductCustomizationForm,
} from "@/lib/product-customization";
import { slugify } from "@/lib/product-utils";
import { normalizeRichText, richTextPlainText } from "@/lib/rich-text";
import { cn } from "@/lib/utils";
import type { ProductFormValues } from "@/types/product";

export const emptyProductFormValues: ProductFormValues = {
  name: "",
  slug: "",
  description: "",
  metaTitle: "",
  metaDescription: "",
  price: "",
  priceWithoutDiscount: "",
  hsnCode: "",
  stock: "",
  categoryIds: [],
  subCategoryIds: [],
  warrantyMonths: "",
  isActive: true,
  isBestSeller: false,
  isFeaturedProduct: false,
  isMostPopular: false,
  isNewArrival: false,
  isRecommended: false,
  productFeatures: [],
  faqs: [],
  customization: [],
  images: [],
};

const MAX_PRODUCT_DESCRIPTION_LENGTH = 2000;
const MAX_META_TITLE_LENGTH = 120;
const MAX_META_DESCRIPTION_LENGTH = 320;
const MAX_PRODUCT_FAQS = 20;
const MAX_FAQ_QUESTION_LENGTH = 300;
const MAX_FAQ_ANSWER_LENGTH = 2000;

const MERCH_TAGS = [
  { key: "isFeaturedProduct" as const, label: "Featured" },
  { key: "isBestSeller" as const, label: "Best seller" },
  { key: "isMostPopular" as const, label: "Most popular" },
  { key: "isNewArrival" as const, label: "New arrival" },
  { key: "isRecommended" as const, label: "Recommended" },
];

type ProductFormProps = {
  mode: "create" | "edit";
  defaultValues: ProductFormValues;
  onSubmit: (values: ProductFormValues) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
  submitLabel?: string;
};

export function ProductForm({
  mode,
  defaultValues,
  onSubmit,
  isSubmitting,
  error,
  submitLabel,
}: ProductFormProps) {
  const [values, setValues] = useState<ProductFormValues>(defaultValues);
  const [featureInput, setFeatureInput] = useState("");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isImageUploading, setIsImageUploading] = useState(false);
  const [section, setSection] = useState<"details" | "customization" | "seo">(
    "details",
  );

  useEffect(() => {
    setValues(defaultValues);
  }, [defaultValues]);

  const categoriesQuery = useQuery({
    queryKey: queryKeys.categories.adminTree,
    queryFn: fetchAdminCategoriesTree,
  });
  const categoriesTree = categoriesQuery.data ?? [];

  const updateField = <K extends keyof ProductFormValues>(
    key: K,
    value: ProductFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const categoryOptions = useMemo(
    () =>
      categoriesTree.map((category) => ({
        value: String(category.id),
        label:
          category.isActive === false
            ? `${category.name} (Inactive)`
            : category.name,
      })),
    [categoriesTree],
  );

  const subCategoryOptions = useMemo(
    () =>
      categoriesTree.flatMap((category) =>
        category.subCategories.map((sub) => ({
          value: String(sub.id),
          label:
            sub.isActive === false
              ? `${category.name} · ${sub.name} (Inactive)`
              : `${category.name} · ${sub.name}`,
        })),
      ),
    [categoriesTree],
  );

  const subIdToCategoryId = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categoriesTree) {
      for (const sub of category.subCategories) {
        map.set(String(sub.id), String(category.id));
      }
    }
    return map;
  }, [categoriesTree]);

  const handleCategoryIdsChange = (nextCategoryIds: string[]) => {
    const nextSet = new Set(nextCategoryIds);
    const allowedSubs = new Set(
      categoriesTree.flatMap((category) =>
        nextSet.has(String(category.id))
          ? category.subCategories.map((sub) => String(sub.id))
          : [],
      ),
    );
    setValues((prev) => ({
      ...prev,
      categoryIds: nextCategoryIds,
      subCategoryIds: prev.subCategoryIds.filter((id) => allowedSubs.has(id)),
    }));
  };

  const handleSubCategoryIdsChange = (nextSubCategoryIds: string[]) => {
    setValues((prev) => {
      const nextCategoryIds = new Set(prev.categoryIds);
      for (const subId of nextSubCategoryIds) {
        const categoryId = subIdToCategoryId.get(subId);
        if (categoryId) nextCategoryIds.add(categoryId);
      }
      return {
        ...prev,
        subCategoryIds: nextSubCategoryIds,
        categoryIds: [...nextCategoryIds],
      };
    });
  };

  const handleNameBlur = () => {
    if (!slugTouched && values.name.trim()) {
      updateField("slug", slugify(values.name));
    }
  };

  const addFeature = () => {
    const trimmed = featureInput.trim();
    if (trimmed && values.productFeatures.length < 50) {
      updateField("productFeatures", [...values.productFeatures, trimmed]);
      setFeatureInput("");
    }
  };

  const removeFeature = (index: number) => {
    updateField(
      "productFeatures",
      values.productFeatures.filter((_, i) => i !== index),
    );
  };

  const basePrice = parseMoney(values.price);
  const maxUnitPrice =
    basePrice + maxCustomizationFormPrices(values.customization);
  const hasCustomizationPremium = maxUnitPrice > basePrice;

  const activeMerchCount = MERCH_TAGS.filter((t) => values[t.key]).length;

  const validate = () => {
    if (!values.name.trim()) return "Product name is required";
    if (!values.slug.trim()) return "Slug is required";
    if (values.categoryIds.length === 0) return "Select at least one category";
    if (values.subCategoryIds.length === 0)
      return "Select at least one sub-category";
    if (!values.price || parseFloat(values.price) < 0)
      return "Valid price is required";
    if (
      values.priceWithoutDiscount.trim() &&
      parseFloat(values.priceWithoutDiscount) < 0
    ) {
      return "Compare-at price must be ≥ 0";
    }
    if (!values.stock || parseInt(values.stock, 10) < 0)
      return "Valid stock is required";
    const warranty = values.warrantyMonths.trim();
    if (warranty) {
      const months = Number.parseInt(warranty, 10);
      if (!Number.isFinite(months) || months < 1) {
        return "Warranty must be an integer ≥ 1 month";
      }
    }
    const hsn = values.hsnCode.trim();
    if (hsn && !/^\d{4,8}$/.test(hsn)) {
      return "HSN code must be 4–8 digits";
    }
    if (isImageUploading) return "Wait for image uploads to finish";
    if (values.images.length > 10) {
      return "Maximum 10 images allowed";
    }
    const descriptionHtml = normalizeRichText(values.description);
    if (descriptionHtml.length > MAX_PRODUCT_DESCRIPTION_LENGTH) {
      return `Description must be ${MAX_PRODUCT_DESCRIPTION_LENGTH} characters or fewer`;
    }
    if (values.metaTitle.trim().length > MAX_META_TITLE_LENGTH) {
      return `SEO title must be ${MAX_META_TITLE_LENGTH} characters or fewer`;
    }
    const metaDescriptionHtml = normalizeRichText(values.metaDescription);
    if (metaDescriptionHtml.length > MAX_META_DESCRIPTION_LENGTH) {
      return `SEO description must be ${MAX_META_DESCRIPTION_LENGTH} characters or fewer`;
    }
    if (values.faqs.length > MAX_PRODUCT_FAQS) {
      return `Maximum ${MAX_PRODUCT_FAQS} FAQs allowed`;
    }
    for (const [index, faq] of values.faqs.entries()) {
      const question = faq.question.trim();
      const answer = faq.answer.trim();
      if (!question && !answer) continue;
      if (!question || !answer) {
        return `FAQ ${index + 1} needs both a question and an answer`;
      }
      if (question.length > MAX_FAQ_QUESTION_LENGTH) {
        return `FAQ ${index + 1} question must be ${MAX_FAQ_QUESTION_LENGTH} characters or fewer`;
      }
      if (answer.length > MAX_FAQ_ANSWER_LENGTH) {
        return `FAQ ${index + 1} answer must be ${MAX_FAQ_ANSWER_LENGTH} characters or fewer`;
      }
    }
    const customizationError = validateProductCustomizationForm(
      values.customization,
    );
    if (customizationError) return customizationError;
    return null;
  };

  const optionGroupCount = new Set(
    values.customization.map((o) => o.groupName.trim()).filter(Boolean),
  ).size;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (err) {
      setValidationError(err);
      const customizationIssue =
        /customization|option “|options must|duplicate option/i.test(err);
      const seoIssue = /SEO|FAQ/i.test(err);
      setSection(
        customizationIssue ? "customization" : seoIssue ? "seo" : "details",
      );
      return;
    }
    setValidationError(null);
    await onSubmit(values);
  };

  const displayError = validationError ?? error;

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_21rem]"
    >
      <div className="min-w-0">
        <Tabs
          value={section}
          onValueChange={(value) =>
            setSection(value as "details" | "customization" | "seo")
          }
          className="gap-4"
        >
          <TabsList className="grid h-11 w-full grid-cols-3 p-1">
            <TabsTrigger value="details" className="gap-2">
              <Package />
              Details
            </TabsTrigger>
            <TabsTrigger value="customization" className="gap-2">
              <Layers />
              Customization
              {optionGroupCount > 0 ? (
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                  {optionGroupCount}
                </span>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value="seo" className="gap-2">
              <Search />
              SEO
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="mt-0 space-y-5">
        <Card className="overflow-hidden shadow-xs">
          <CardHeader className="border-b bg-muted/20 pb-4">
            <div>
              <CardTitle>Product details</CardTitle>
              <CardDescription>
                Name, category, and storefront copy
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="name">Product name</Label>
                <Input
                  id="name"
                  value={values.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  onBlur={handleNameBlur}
                  placeholder="e.g. Warmly Lounge Chair"
                  className="h-10"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="slug">Slug</Label>
                <Input
                  id="slug"
                  value={values.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    updateField("slug", e.target.value);
                  }}
                  placeholder="e.g. warmly-lounge-chair"
                  className="h-10 font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Unique URL identifier across all products
                </p>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="description">Description</Label>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {normalizeRichText(values.description).length}/
                    {MAX_PRODUCT_DESCRIPTION_LENGTH}
                  </span>
                </div>
                <RichTextEditor
                  id="description"
                  value={values.description}
                  onChange={(description) =>
                    updateField("description", description)
                  }
                  placeholder="Describe materials, craftsmanship, and key features. Use H2 and H3 for sections."
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Categories</Label>
                <MultiSelect
                  options={categoryOptions}
                  value={values.categoryIds}
                  onChange={handleCategoryIdsChange}
                  searchable
                  searchPlaceholder="Search categories…"
                  placeholder={
                    categoriesQuery.isLoading
                      ? "Loading categories…"
                      : "Select categories"
                  }
                  disabled={categoriesQuery.isLoading || isSubmitting}
                  emptyMessage="No categories found"
                />
                {categoriesQuery.isError ? (
                  <p className="text-xs text-destructive">
                    Could not load categories. Refresh and try again.
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Select one or more categories. Choosing a sub-category below
                    also selects its parent category.
                  </p>
                )}
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Sub-categories</Label>
                <MultiSelect
                  options={subCategoryOptions}
                  value={values.subCategoryIds}
                  onChange={handleSubCategoryIdsChange}
                  searchable
                  searchPlaceholder="Search sub-categories…"
                  placeholder={
                    categoriesQuery.isLoading
                      ? "Loading sub-categories…"
                      : "Select sub-categories"
                  }
                  disabled={categoriesQuery.isLoading || isSubmitting}
                  emptyMessage="No sub-categories found"
                />
                <p className="text-xs text-muted-foreground">
                  All sub-categories are listed. Selecting one adds its category
                  automatically.
                </p>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Label>Product features</Label>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {values.productFeatures.length}/50
                </span>
              </div>
              <div className="flex gap-2">
                <Input
                  value={featureInput}
                  onChange={(e) => setFeatureInput(e.target.value)}
                  placeholder="e.g. 1-year warranty"
                  className="h-10"
                  onKeyDown={(e) =>
                    e.key === "Enter" && (e.preventDefault(), addFeature())
                  }
                />
                <Button type="button" variant="outline" onClick={addFeature}>
                  Add
                </Button>
              </div>
              {values.productFeatures.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {values.productFeatures.map((feature, index) => (
                    <span
                      key={`${feature}-${index}`}
                      className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-2.5 py-1 text-xs"
                    >
                      {feature}
                      <button
                        type="button"
                        onClick={() => removeFeature(index)}
                        className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                        aria-label={`Remove ${feature}`}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <ProductImageUploader
          key={`${mode}-${defaultValues.slug}-${defaultValues.images.map((img) => img.url).join(",")}`}
          images={values.images}
          onChange={(images) => updateField("images", images)}
          productName={values.name}
          disabled={isSubmitting}
          onUploadingChange={setIsImageUploading}
        />
          </TabsContent>

          <TabsContent value="seo" className="mt-0">
            <Card className="overflow-hidden shadow-xs">
              <CardHeader className="border-b bg-muted/20 pb-4">
                <CardTitle>SEO</CardTitle>
                <CardDescription>
                  Search title, description, and product FAQs for the storefront
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="metaTitle">SEO title</Label>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {values.metaTitle.trim().length}/{MAX_META_TITLE_LENGTH}
                    </span>
                  </div>
                  <Input
                    id="metaTitle"
                    value={values.metaTitle}
                    maxLength={MAX_META_TITLE_LENGTH}
                    onChange={(e) => updateField("metaTitle", e.target.value)}
                    placeholder="e.g. Oak Dining Table | Chaaya Furnitures"
                    className="h-10"
                    disabled={isSubmitting}
                  />
                  <p className="text-xs text-muted-foreground">
                    Leave empty to fall back to the product name.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="metaDescription">SEO description</Label>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {normalizeRichText(values.metaDescription).length}/
                      {MAX_META_DESCRIPTION_LENGTH}
                    </span>
                  </div>
                  <RichTextEditor
                    id="metaDescription"
                    value={values.metaDescription}
                    onChange={(metaDescription) =>
                      updateField("metaDescription", metaDescription)
                    }
                    placeholder="Short search description. Use H2 and H3 if you need section headings."
                    disabled={isSubmitting}
                    minHeightClassName="min-h-28"
                  />
                  <p className="text-xs text-muted-foreground">
                    Visible text: {richTextPlainText(values.metaDescription).length}{" "}
                    characters. Leave empty to fall back to the product
                    description.
                  </p>
                </div>

                <Separator />

                <ProductFaqEditor
                  faqs={values.faqs}
                  onChange={(faqs) => updateField("faqs", faqs)}
                  disabled={isSubmitting}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="customization" className="mt-0">
            <Card className="overflow-hidden shadow-xs">
              <CardContent className="space-y-5 pt-5">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm text-muted-foreground">
                    Work on one group at a time. Customers pick a single value;
                    photos and extra prices show on the storefront.
                  </p>
                  <div className="shrink-0 rounded-md border bg-muted/20 px-2.5 py-1 text-xs tabular-nums text-muted-foreground">
                    {values.customization.length} /{" "}
                    {MAX_PRODUCT_CUSTOMIZATION_OPTIONS}
                  </div>
                </div>
                <ProductOptionGroupsEditor
                  options={values.customization}
                  onChange={(customization) =>
                    updateField("customization", customization)
                  }
                  basePrice={basePrice}
                  disabled={isSubmitting}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
        <Card className="overflow-hidden shadow-xs">
          <CardHeader className="border-b bg-muted/20 pb-3">
            <CardTitle className="text-base">Publish</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">Storefront</p>
                <p className="text-xs text-muted-foreground">
                  {values.isActive ? "Visible when saved" : "Hidden from shop"}
                </p>
              </div>
              <Switch
                id="active"
                checked={values.isActive}
                onCheckedChange={(checked) => updateField("isActive", checked)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="price">Selling ₹</Label>
                <Input
                  id="price"
                  type="number"
                  value={values.price}
                  onChange={(e) => updateField("price", e.target.value)}
                  placeholder="0"
                  min="0"
                  step="0.01"
                  className="h-9 tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="stock">Stock</Label>
                <Input
                  id="stock"
                  type="number"
                  value={values.stock}
                  onChange={(e) => updateField("stock", e.target.value)}
                  placeholder="0"
                  min="0"
                  className="h-9 tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="priceWithoutDiscount">Compare-at / MRP</Label>
              <Input
                id="priceWithoutDiscount"
                type="number"
                value={values.priceWithoutDiscount}
                onChange={(e) =>
                  updateField("priceWithoutDiscount", e.target.value)
                }
                placeholder="Optional"
                min="0"
                step="0.01"
                className="h-9 tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="warrantyMonths">Warranty (months)</Label>
              <Input
                id="warrantyMonths"
                type="number"
                value={values.warrantyMonths}
                onChange={(e) =>
                  updateField("warrantyMonths", e.target.value)
                }
                placeholder="Optional · e.g. 12"
                min="1"
                step="1"
                className="h-9 tabular-nums"
              />
              <p className="text-xs text-muted-foreground">
                Leave empty for no warranty. Clear and save to remove.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hsnCode">HSN code</Label>
              <Input
                id="hsnCode"
                value={values.hsnCode}
                onChange={(e) =>
                  updateField(
                    "hsnCode",
                    e.target.value.replace(/\D/g, "").slice(0, 8),
                  )
                }
                placeholder="Optional · 4–8 digits"
                inputMode="numeric"
                maxLength={8}
                className="h-9 tabular-nums"
              />
              <p className="text-xs text-muted-foreground">
                Used on tax invoices; falls back to store default when empty.
              </p>
            </div>

            {basePrice > 0 && (
              <div className="rounded-lg border bg-muted/30 px-3 py-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Base</span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(basePrice)}
                  </span>
                </div>
                {hasCustomizationPremium && (
                  <div className="mt-1.5 flex items-center justify-between gap-2 border-t pt-1.5">
                    <span className="text-muted-foreground">
                      Up to (with options)
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatCurrency(maxUnitPrice)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden shadow-xs">
          <CardHeader className="border-b bg-muted/20 pb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Tag className="size-3.5 text-muted-foreground" />
                <CardTitle className="text-base">Merchandising</CardTitle>
              </div>
              {activeMerchCount > 0 && (
                <span className="text-xs tabular-nums text-muted-foreground">
                  {activeMerchCount} on
                </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="flex flex-wrap gap-2">
              {MERCH_TAGS.map((tag) => {
                const on = values[tag.key];
                return (
                  <button
                    key={tag.key}
                    type="button"
                    onClick={() => updateField(tag.key, !on)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors active:scale-[0.97]",
                      on
                        ? "border-foreground/15 bg-foreground text-background"
                        : "border-border bg-background text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                    )}
                  >
                    {tag.label}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden shadow-xs">
          <CardContent className="space-y-2 pt-4 text-xs text-muted-foreground">
            <SummaryRow
              label="Categories"
              value={String(values.categoryIds.length)}
            />
            <SummaryRow
              label="Sub-categories"
              value={String(values.subCategoryIds.length)}
            />
            <SummaryRow
              label="Images"
              value={String(values.images.length)}
            />
            <SummaryRow
              label="Option groups"
              value={String(
                new Set(
                  values.customization
                    .map((o) => o.groupName.trim())
                    .filter(Boolean),
                ).size,
              )}
            />
            <SummaryRow
              label="Options"
              value={String(values.customization.length)}
            />
            <SummaryRow
              label="Features"
              value={String(values.productFeatures.length)}
            />
            <SummaryRow
              label="FAQs"
              value={String(
                values.faqs.filter(
                  (faq) => faq.question.trim() && faq.answer.trim(),
                ).length,
              )}
            />
          </CardContent>
        </Card>

        {displayError && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {displayError}
          </div>
        )}

        <Button
          type="submit"
          disabled={isSubmitting || isImageUploading}
          className="h-11 w-full text-sm font-medium"
        >
          {isSubmitting
            ? "Saving..."
            : submitLabel ??
              (mode === "create" ? "Save product" : "Update product")}
        </Button>
      </aside>
    </form>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span>{label}</span>
      <span className="font-medium tabular-nums text-foreground">{value}</span>
    </div>
  );
}
