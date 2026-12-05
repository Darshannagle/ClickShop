import { endPoint } from "@/config/siteConfig";
import { getAPIData } from "@/helper/apiHelper";
import {
  Box,
  Chip,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import type { ChipProps } from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useParams } from "react-router-dom";

/* ---------- Types ---------- */

interface ProductSnapshot {
  id: string;
  name: string;
  brand: string;
  images: string[];
}

interface OrderItem {
  id: string;
  quantity: number;
  soldPrice: string;
  productSnapshot: ProductSnapshot;
}

interface Address {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  country: string;
  pinCode: string;
  addressType: string;
}

interface OrderData {
  id: string;
  totalAmount: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  createdAt: string;
  address: Address;
  orderItems: OrderItem[];
}

/* ---------- Helpers (outside the component: not re-created every render) ---------- */

const STATUS_MAP: Record<string, { label: string; color: ChipProps["color"] }> =
  {
    delivered: { label: "Delivered", color: "success" },
    completed: { label: "Delivered", color: "success" },
    processing: { label: "Processing", color: "primary" },
    preparing: { label: "Processing", color: "primary" },
    confirmed: { label: "Confirmed", color: "primary" },
    shipped: { label: "Shipped", color: "info" },
    cancelled: { label: "Cancelled", color: "error" },
    pending: { label: "Pending", color: "warning" },
  };

const getStatusProps = (status?: string) =>
  STATUS_MAP[status?.toLowerCase() ?? ""] ?? {
    label: status ?? "Unknown",
    color: "default" as ChipProps["color"],
  };

const formatINR = (value: string | number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value));

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const toTitleCase = (s: string) =>
  s?.charAt(0)?.toUpperCase() + s?.slice(1)?.toLowerCase();

/* ---------- Mock data (replace with an API call keyed on orderId) ---------- */

// const MOCK_ORDER: OrderData = {
//   id: "8b98573b-047f-499b-a0ca-09bfde1e0abf",
//   totalAmount: "72404",
//   orderStatus: "CONFIRMED",
//   paymentStatus: "PAID",
//   paymentMethod: "ONLINE",
//   createdAt: "2026-11-07T11:35:17.056Z",
//   address: {
//     addressLine1: "63 - Arbuda Nagar 2",
//     addressLine2: "Ramtalavdi, Mission Road",
//     city: "Nadiad",
//     state: "Gujarat",
//     country: "India",
//     pinCode: "387002",
//     addressType: "HOME",
//   },
//   orderItems: [
//     {
//       id: "bc3e99cc-7f38-460d-819a-3ed8de8ea61c",
//       quantity: 2,
//       soldPrice: "12707",
//       productSnapshot: {
//         id: "c79b8aac-b63c-4077-acae-6ebc7a0dd6a6",
//         name: "Samsung Galaxy Tab A11 WiFi Model (International Version), 8.7 inches, 64GB + 4GB with Model Number SM-X133 (Gray)",
//         brand: "SAMSUNG",
//         images: ["https://m.media-amazon.com/images/I/41lskqHmqNL._AC_.jpg"],
//       },
//     },
//     {
//       id: "6417855e-fb58-483a-a7dc-c60a60c417f2",
//       quantity: 1,
//       soldPrice: "46990",
//       productSnapshot: {
//         id: "1f4e1e46-9e63-4038-b55f-3ee9fbf9318e",
//         name: "Canon EOS R100 24.1 MP Mirrorless Camera (Black) with RF-S18-45mm f/4.5-6.3 is STM Optical Zoom Lens | 4k Video",
//         brand: "Canon",
//         images: [
//           "https://m.media-amazon.com/images/I/81Tib6mb8eL._SL1500_.jpg",
//         ],
//       },
//     },
//   ],
// };

/* ---------- Small presentational pieces ---------- */

const SummaryRow = ({ label, value }: { label: string; value: string }) => (
  <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
    <Typography variant="body2" color="text.secondary">
      {label}
    </Typography>
    <Typography variant="body2" fontWeight={500} textAlign="right">
      {value}
    </Typography>
  </Box>
);

const ItemCard = ({ item }: { item: OrderItem }) => {
  // Use the snapshot: it records the product as it was when ordered.
  // The live `product` can be renamed, repriced or deleted later.
  const { name, brand, images } = item.productSnapshot;
  const lineTotal = Number(item.soldPrice) * item.quantity;

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        alignItems: { xs: "stretch", sm: "center" },
        gap: { xs: 2, sm: 3 },
      }}
    >
      <Box
        sx={{
          flexShrink: 0,
          width: { xs: "100%", sm: 96 },
          height: { xs: 160, sm: 96 },
          bgcolor: "common.white",
          borderRadius: 1,
          p: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Box
          component="img"
          src={images?.[0]}
          alt={name}
          loading="lazy"
          sx={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
        />
      </Box>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary">
          {toTitleCase(brand)}
        </Typography>
        <Typography
          variant="body1"
          fontWeight={500}
          title={name}
          sx={{
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {name}
        </Typography>
        <Typography variant="body2" color="text.secondary" mt={0.5}>
          {formatINR(item.soldPrice)} × {item.quantity}
        </Typography>
      </Box>

      <Typography
        variant="subtitle1"
        fontWeight={600}
        sx={{
          alignSelf: { xs: "flex-end", sm: "center" },
          whiteSpace: "nowrap",
        }}
      >
        {formatINR(lineTotal)}
      </Typography>
    </Paper>
  );
};

/* ---------- Page ---------- */

const Order = () => {
  const { orderId } = useParams(); // TODO: fetch the order by this id
  const [order, setOrder] = useState<OrderData>({} as OrderData);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await getAPIData(`${endPoint.order.details}/${orderId}`);
      if (res?.code === "0000") setOrder(res?.data ?? {});
      else {
        toast.error(res?.message || "Failed to fetch order");
      }
    } catch (error) {
      toast.error(error?.message || "Failed to fetch order");
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const { color, label } = getStatusProps(order?.orderStatus);
  const itemCount = order?.orderItems?.reduce((sum, i) => sum + i.quantity, 0);
  const { address } = order;

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 } }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          alignItems: { xs: "flex-start", sm: "center" },
          justifyContent: "space-between",
          gap: 1.5,
          mb: 3,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" fontWeight={600}>
            Order #{(orderId ?? order?.id)?.slice(0, 8)}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Placed on {formatDate(order?.createdAt)} · {itemCount}{" "}
            {itemCount === 1 ? "item" : "items"}
          </Typography>
        </Box>
        <Chip label={label} color={color} sx={{ fontWeight: 600 }} />
      </Box>

      {/* Items + summary: stacked on mobile, side by side from md up */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            md: "minmax(0, 2fr) minmax(0, 1fr)",
          },
          gap: 3,
          alignItems: "start",
        }}
      >
        <Stack spacing={2}>
          {(order?.orderItems || []).map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </Stack>

        <Paper
          variant="outlined"
          sx={{
            p: 2.5,
            position: { md: "sticky" },
            top: { md: 16 },
          }}
        >
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Order summary
          </Typography>
          <Stack spacing={1}>
            <SummaryRow
              label="Payment"
              value={`${toTitleCase(order?.paymentStatus)} · ${toTitleCase(
                order?.paymentMethod,
              )}`}
            />
            <SummaryRow label="Items" value={String(itemCount)} />
          </Stack>
          <Divider sx={{ my: 2 }} />
          <Box sx={{ display: "flex", justifyContent: "space-between" }}>
            <Typography variant="subtitle1" fontWeight={600}>
              Total
            </Typography>
            <Typography variant="subtitle1" fontWeight={700}>
              {formatINR(order?.totalAmount)}
            </Typography>
          </Box>
          <Divider sx={{ my: 2 }} />
          <Typography variant="subtitle2" fontWeight={600} gutterBottom>
            Delivery address ({toTitleCase(address?.addressType)})
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {address?.addressLine1}
            {address?.addressLine2 && (
              <>
                <br />
                {address?.addressLine2}
              </>
            )}
            <br />
            {address?.city}, {address?.state} {address?.pinCode}
            <br />
            {address?.country}
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
};

export default Order;
