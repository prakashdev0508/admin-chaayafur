import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/layout/PageHeader";
import { QuotationLineItemsEditor } from "@/components/quotations/QuotationLineItemsEditor";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import { queryKeys } from "@/lib/query-keys";
import { isValidGstin } from "@/lib/address-utils";
import { usePincodeLookup } from "@/hooks/usePincodeLookup";
import { buildOrderAddressSnapshot } from "@/lib/order-address-snapshot";
import {
  clampDiscountPercent,
  discountedUnitPrice,
  listUnitPriceFromDiscounted,
} from "@/lib/manual-order-discount";
import { isValidHsnCode } from "@/lib/product-utils";
import { createAdminOrder } from "@/services/orders.service";
import type { CreateAdminOrderPayload } from "@/types/order";
import type { OrderLineInput } from "@/types/order";
import type { QuotationLineItem } from "@/types/quotation";

export function ManualOrderCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [phone, setPhone] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [email, setEmail] = useState("");

  const [shippingLine1, setShippingLine1] = useState("");
  const [shippingLine2, setShippingLine2] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingState, setShippingState] = useState("");
  const [shippingZipCode, setShippingZipCode] = useState("");
  const [shippingCountry, setShippingCountry] = useState("IN");
  const [shippingGstin, setShippingGstin] = useState("");

  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [billingLine1, setBillingLine1] = useState("");
  const [billingLine2, setBillingLine2] = useState("");
  const [billingCity, setBillingCity] = useState("");
  const [billingState, setBillingState] = useState("");
  const [billingZipCode, setBillingZipCode] = useState("");
  const [billingCountry, setBillingCountry] = useState("IN");
  const [billingGstin, setBillingGstin] = useState("");

  const [deliveryFloor, setDeliveryFloor] = useState<number>(0);
  const [liftAccessAvailable, setLiftAccessAvailable] = useState(false);
  const [withoutPaymentLink, setWithoutPaymentLink] = useState(false);

  const [items, setItems] = useState<QuotationLineItem[]>([]);
  const [listPrices, setListPrices] = useState<Record<string, number>>({});
  const [discountPercent, setDiscountPercent] = useState<number | null>(null);

  const shippingPincodeLookup = usePincodeLookup(shippingZipCode, {
    onResolved: (result) => {
      setShippingCity(result.city);
      setShippingState(result.state);
    },
  });

  const billingPincodeLookup = usePincodeLookup(
    billingSameAsShipping ? "" : billingZipCode,
    {
      onResolved: (result) => {
        setBillingCity(result.city);
        setBillingState(result.state);
      },
    },
  );

  const canSubmitHint = useMemo(() => {
    if (items.length === 0) return "Add at least one item";
    if (
      discountPercent != null &&
      (!Number.isFinite(discountPercent) || discountPercent < 0)
    )
      return "Enter a discount percentage";
    if (discountPercent != null && discountPercent > 100)
      return "Percentage discount cannot exceed 100";
    if (!phone.trim()) return "Enter customer phone";
    if (!recipientName.trim()) return "Enter recipient name";
    if (!shippingLine1.trim()) return "Enter shipping address";
    if (!shippingCity.trim() || !shippingState.trim() || !shippingZipCode.trim())
      return "Enter full shipping address";
    if (!billingSameAsShipping) {
      if (
        !billingLine1.trim() ||
        !billingCity.trim() ||
        !billingState.trim() ||
        !billingZipCode.trim()
      ) {
        return "Enter full billing address";
      }
    }
    return null;
  }, [
    items.length,
    phone,
    recipientName,
    shippingLine1,
    shippingCity,
    shippingState,
    shippingZipCode,
    billingSameAsShipping,
    billingLine1,
    billingCity,
    billingState,
    billingZipCode,
    discountPercent,
  ]);

  const createMutation = useMutation({
    mutationFn: (payload: CreateAdminOrderPayload) => createAdminOrder(payload),
    onSuccess: async (order, variables) => {
      if (order.payment?.paymentLinkUrl) {
        toast.success("Order created — share the payment link with the customer");
      } else if (order.status === "PAYMENT_FAILED") {
        toast.error("Order created but the payment link could not be generated");
      } else if (variables.withoutPaymentLink) {
        toast.success("Manual order created without payment link");
      } else {
        toast.success("Manual order created");
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      navigate(`/orders/${order.id}`);
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to create manual order",
      );
    },
  });

  function applyDiscountToItems(
    nextItems: QuotationLineItem[],
    bases: Record<string, number>,
    percent: number | null,
  ) {
    return nextItems.map((item) => {
      const listPrice = bases[item.id] ?? item.unitPrice;
      return {
        ...item,
        unitPrice:
          percent != null && percent > 0
            ? discountedUnitPrice(listPrice, percent)
            : listPrice,
      };
    });
  }

  function handleItemsChange(nextItems: QuotationLineItem[]) {
    const bases = { ...listPrices };
    const nextIds = new Set(nextItems.map((item) => item.id));
    for (const id of Object.keys(bases)) {
      if (!nextIds.has(id)) delete bases[id];
    }

    const pricedItems = nextItems.map((item) => {
      const previous = items.find((current) => current.id === item.id);
      if (!previous) {
        bases[item.id] = item.unitPrice;
        return discountPercent != null && discountPercent > 0
          ? {
              ...item,
              unitPrice: discountedUnitPrice(item.unitPrice, discountPercent),
            }
          : item;
      }

      if (item.unitPrice !== previous.unitPrice) {
        bases[item.id] =
          discountPercent != null &&
          discountPercent > 0 &&
          discountPercent < 100
            ? listUnitPriceFromDiscounted(item.unitPrice, discountPercent)
            : item.unitPrice;
      } else if (bases[item.id] == null) {
        bases[item.id] = item.unitPrice;
      }

      return item;
    });

    setListPrices(bases);
    setItems(pricedItems);
  }

  function handleDiscountPercentChange(raw: string) {
    if (raw.trim() === "") {
      setDiscountPercent(null);
      setItems((current) => applyDiscountToItems(current, listPrices, null));
      return;
    }

    const parsed = Number.parseFloat(raw);
    if (!Number.isFinite(parsed)) {
      setDiscountPercent(null);
      setItems((current) => applyDiscountToItems(current, listPrices, null));
      return;
    }

    const percent = clampDiscountPercent(parsed);
    setDiscountPercent(percent);
    setItems((current) => applyDiscountToItems(current, listPrices, percent));
  }

  async function handleCreate() {
    const normalizedPhone = phone.trim();
    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
      toast.error("Enter a valid 10-digit Indian mobile number");
      return;
    }
    if (!recipientName.trim()) {
      toast.error("Recipient name is required");
      return;
    }
    if (!shippingLine1.trim() || !shippingCity.trim() || !shippingState.trim()) {
      toast.error("Shipping address is incomplete");
      return;
    }
    if (!shippingZipCode.trim()) {
      toast.error("Shipping PIN code is required");
      return;
    }
    if (items.length === 0) {
      toast.error("Add at least one item");
      return;
    }
    const invalidHsn = items.find(
      (item) => !isValidHsnCode(item.hsnCode ?? ""),
    );
    if (invalidHsn) {
      toast.error(
        `HSN for "${invalidHsn.productName}" must be 4–8 digits when provided`,
      );
      return;
    }
    if (!isValidGstin(shippingGstin)) {
      toast.error("Shipping GSTIN must be 15 characters when provided");
      return;
    }
    if (!billingSameAsShipping && !isValidGstin(billingGstin)) {
      toast.error("Billing GSTIN must be 15 characters when provided");
      return;
    }
    if (discountPercent != null) {
      if (!Number.isFinite(discountPercent) || discountPercent < 0) {
        toast.error("Enter a discount percentage");
        return;
      }
      if (discountPercent > 100) {
        toast.error("Percentage discount cannot exceed 100");
        return;
      }
    }

    const shipping = buildOrderAddressSnapshot({
      name: recipientName,
      email,
      phone: normalizedPhone,
      line1: shippingLine1,
      line2: shippingLine2,
      city: shippingCity,
      state: shippingState,
      zipCode: shippingZipCode,
      country: shippingCountry,
      gstin: shippingGstin,
    });

    const billing =
      billingSameAsShipping
        ? undefined
        : buildOrderAddressSnapshot({
            name: recipientName,
            email,
            phone: normalizedPhone,
            line1: billingLine1,
            line2: billingLine2,
            city: billingCity,
            state: billingState,
            zipCode: billingZipCode,
            country: billingCountry,
            gstin: billingGstin,
          });

    if (!billingSameAsShipping) {
      if (
        !billingLine1.trim() ||
        !billingCity.trim() ||
        !billingState.trim() ||
        !billingZipCode.trim()
      ) {
        toast.error("Billing address is incomplete");
        return;
      }
    }

    const persistReducedPrices =
      discountPercent != null && discountPercent > 0;

    const orderItems: OrderLineInput[] = items.map((item) => {
      const image =
        item.imageUrl && item.imageStorageKey
          ? { url: item.imageUrl, storageKey: item.imageStorageKey }
          : null;
      const hsn = item.hsnCode?.trim() ?? "";
      const sendAsCustom =
        persistReducedPrices || item.productId == null || item.productId === 0;

      if (sendAsCustom) {
        return {
          type: "CUSTOM",
          productName: item.productName.trim(),
          quantity: item.quantity,
          price: item.unitPrice,
          ...(hsn ? { hsnCode: hsn } : {}),
          ...(image ? { image } : {}),
        };
      }

      return {
        type: "CATALOG",
        productId: item.productId as number,
        quantity: item.quantity,
        ...(hsn ? { hsnCode: hsn } : {}),
      };
    });

    const payload: CreateAdminOrderPayload = {
      phone: normalizedPhone,
      shipping,
      billingSameAsShipping,
      ...(billing ? { billing } : {}),
      deliveryFloor,
      liftAccessAvailable,
      items: orderItems,
      ...(withoutPaymentLink ? { withoutPaymentLink: true } : {}),
    };

    await createMutation.mutateAsync(payload);
  }

  return (
    <div className="flex flex-col gap-4 pb-24">
      <PageHeader
        title="Create manual order"
        description="Creates a MANUAL order with an optional shareable payment link."
        action={
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2">
              <div className="min-w-0">
                <p className="text-sm font-medium leading-none">Skip payment link</p>
              </div>
              <Switch
                checked={withoutPaymentLink}
                onCheckedChange={setWithoutPaymentLink}
              />
            </div>
            <Button
              type="button"
              onClick={() => void handleCreate()}
              disabled={createMutation.isPending || Boolean(canSubmitHint)}
            >
              {createMutation.isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                "Create order"
              )}
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Customer & addresses</CardTitle>
          <CardDescription>
            Shipping and billing snapshots are stored on the MANUAL order — not
            in the customer address book. Catalog stock is decremented on create.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="recipientName">Recipient name</Label>
              <Input
                id="recipientName"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Priya Sharma"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Customer phone</Label>
              <Input
                id="phone"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="9876543210"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="email">Email (optional)</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@example.com"
              />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-lg border bg-muted/10 p-4">
              <p className="text-sm font-medium">Shipping snapshot</p>
              <div className="space-y-2">
                <Label htmlFor="shippingLine1">Address line 1</Label>
                <Input
                  id="shippingLine1"
                  value={shippingLine1}
                  onChange={(e) => setShippingLine1(e.target.value)}
                  placeholder="H.No. 8-2-293, Banjara Hills"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shippingLine2">Address line 2 (optional)</Label>
                <Input
                  id="shippingLine2"
                  value={shippingLine2}
                  onChange={(e) => setShippingLine2(e.target.value)}
                  placeholder="Landmark / flat no."
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="shippingZipCode">PIN code</Label>
                  <Input
                    id="shippingZipCode"
                    inputMode="numeric"
                    maxLength={6}
                    pattern="\d{6}"
                    title="6-digit Indian PIN code"
                    value={shippingZipCode}
                    onChange={(e) =>
                      setShippingZipCode(
                        e.target.value.replace(/\D/g, "").slice(0, 6),
                      )
                    }
                    placeholder="500034"
                  />
                  {shippingPincodeLookup.isLoading && (
                    <p className="text-xs text-muted-foreground">
                      Looking up city and state…
                    </p>
                  )}
                  {shippingPincodeLookup.error && (
                    <p className="text-xs text-destructive">
                      {shippingPincodeLookup.error}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shippingCountry">Country</Label>
                  <Input
                    id="shippingCountry"
                    value={shippingCountry}
                    onChange={(e) => setShippingCountry(e.target.value)}
                    placeholder="IN"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shippingCity">City</Label>
                  <Input
                    id="shippingCity"
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    placeholder="Hyderabad"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shippingState">State</Label>
                  <Input
                    id="shippingState"
                    value={shippingState}
                    onChange={(e) => setShippingState(e.target.value)}
                    placeholder="Telangana"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="shippingGstin">
                    GSTIN{" "}
                    <span className="text-muted-foreground">(optional)</span>
                  </Label>
                  <Input
                    id="shippingGstin"
                    value={shippingGstin}
                    onChange={(e) =>
                      setShippingGstin(
                        e.target.value.toUpperCase().replace(/\s/g, "").slice(0, 15),
                      )
                    }
                    placeholder="15-character GSTIN"
                    className="uppercase"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-lg border bg-muted/10 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">Billing snapshot</p>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Same as shipping
                  </span>
                  <Switch
                    checked={billingSameAsShipping}
                    onCheckedChange={setBillingSameAsShipping}
                  />
                </div>
              </div>

              {!billingSameAsShipping ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="billingLine1">Address line 1</Label>
                    <Input
                      id="billingLine1"
                      value={billingLine1}
                      onChange={(e) => setBillingLine1(e.target.value)}
                      placeholder="H.No. ..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="billingLine2">Address line 2 (optional)</Label>
                    <Input
                      id="billingLine2"
                      value={billingLine2}
                      onChange={(e) => setBillingLine2(e.target.value)}
                      placeholder="Landmark / flat no."
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="billingZipCode">PIN code</Label>
                      <Input
                        id="billingZipCode"
                        inputMode="numeric"
                        maxLength={6}
                        pattern="\d{6}"
                        title="6-digit Indian PIN code"
                        value={billingZipCode}
                        onChange={(e) =>
                          setBillingZipCode(
                            e.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                        placeholder="500034"
                      />
                      {billingPincodeLookup.isLoading && (
                        <p className="text-xs text-muted-foreground">
                          Looking up city and state…
                        </p>
                      )}
                      {billingPincodeLookup.error && (
                        <p className="text-xs text-destructive">
                          {billingPincodeLookup.error}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="billingCountry">Country</Label>
                      <Input
                        id="billingCountry"
                        value={billingCountry}
                        onChange={(e) => setBillingCountry(e.target.value)}
                        placeholder="IN"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="billingCity">City</Label>
                      <Input
                        id="billingCity"
                        value={billingCity}
                        onChange={(e) => setBillingCity(e.target.value)}
                        placeholder="Hyderabad"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="billingState">State</Label>
                      <Input
                        id="billingState"
                        value={billingState}
                        onChange={(e) => setBillingState(e.target.value)}
                        placeholder="Telangana"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="billingGstin">
                      GSTIN{" "}
                      <span className="text-muted-foreground">(optional)</span>
                    </Label>
                    <Input
                      id="billingGstin"
                      value={billingGstin}
                      onChange={(e) =>
                        setBillingGstin(
                          e.target.value.toUpperCase().replace(/\s/g, "").slice(0, 15),
                        )
                      }
                      placeholder="15-character GSTIN"
                      className="uppercase"
                    />
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Billing will be the same as shipping.
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="deliveryFloor">Delivery floor</Label>
              <Input
                id="deliveryFloor"
                type="number"
                value={deliveryFloor}
                onChange={(e) =>
                  setDeliveryFloor(Number.isFinite(Number(e.target.value)) ? Number(e.target.value) : 0)
                }
              />
            </div>
            <div className="flex items-end justify-between rounded-lg border bg-background p-4">
              <div>
                <Label>Lift access available</Label>
                <p className="text-xs text-muted-foreground">
                  Whether delivery staff can use a lift.
                </p>
              </div>
              <Switch
                checked={liftAccessAvailable}
                onCheckedChange={setLiftAccessAvailable}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Items</CardTitle>
          <CardDescription>
            Add CATALOG products and/or CUSTOM off-catalog items (with optional line images).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <QuotationLineItemsEditor items={items} onChange={handleItemsChange} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Discount</CardTitle>
          <CardDescription>
            Percentage only. The unit price of every added item is reduced on
            this form before the order is created.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="manual-discount-percent">Discount (%)</Label>
              <Input
                id="manual-discount-percent"
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={discountPercent ?? ""}
                onChange={(event) =>
                  handleDiscountPercentChange(event.target.value)
                }
                placeholder="e.g. 10"
              />
            </div>
            {discountPercent != null && discountPercent > 0 ? (
              <p className="self-end text-sm text-muted-foreground">
                Every unit price is reduced by {discountPercent}%.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {canSubmitHint ? (
        <p className="text-sm text-muted-foreground">{canSubmitHint}</p>
      ) : null}
    </div>
  );
}

