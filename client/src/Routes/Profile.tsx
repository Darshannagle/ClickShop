import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  Grid,
  IconButton,
  InputAdornment,
  Radio,
  RadioGroup,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
  AccessTime,
  AccountCircle,
  ChevronRight,
  Close,
  Delete,
  Edit,
  Email,
  LocationOn,
  Person,
  Phone,
  SaveOutlined,
  ShoppingBag,
  ShoppingBagOutlined,
} from "@mui/icons-material";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

import { getAPIData, HTTP_METHODS } from "../helper/apiHelper";
import { endPoint } from "../config/siteConfig";
import Constant from "@/config/Constant";

/* -------------------------------------------------------------------------- */
/*                               SHARED STYLING                               */
/* -------------------------------------------------------------------------- */

const BRAND = "var(--secondary-color)";

const cardSx = {
  borderRadius: 3,
  border: "1px solid",
  borderColor: "divider",
  boxShadow: "none",
};

const inputSx = {
  "& .MuiOutlinedInput-root": { borderRadius: 2, backgroundColor: "#fff" },
};

const tabSx = {
  textTransform: "none",
  fontSize: { xs: 12, md: 14 },
  fontWeight: 500,
  minHeight: { xs: 64, md: 52 },
  color: "text.secondary",
  // desktop: icon + label on one row, left aligned
  flexDirection: { xs: "column", md: "row" },
  justifyContent: { xs: "center", md: "flex-start" },
  gap: { xs: 0.25, md: 1.5 },
  px: { md: 3 },
  "& .MuiTab-iconWrapper": { m: "0 !important" },
  "&.Mui-selected": { color: BRAND, fontWeight: 600 },
} as const;

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

interface Profile {
  fullName: string;
  email: string;
  phone: string;
  gender: "MALE" | "FEMALE" | "OTHERS" | string;
}

interface Address {
  id: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  country: string;
  pinCode: string;
  addressType: "HOME" | "WORK";
  default: boolean;
}

const EMPTY_PROFILE: Profile = {
  fullName: "",
  email: "",
  phone: "",
  gender: "MALE",
};

const EMPTY_ADDRESS: Address = {
  id: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  country: "",
  pinCode: "",
  addressType: "HOME",
  default: false,
};

// API sometimes returns addressType as a string, sometimes as { key, label }
const addressTypeKey = (t: any): "HOME" | "WORK" =>
  ((typeof t === "string" ? t : t?.key) as "HOME" | "WORK") ?? "HOME";

const addressTypeLabel = (t: any) =>
  typeof t === "object" && t?.label
    ? t.label
    : addressTypeKey(t) === "WORK"
      ? "Work"
      : "Home";

/* -------------------------------------------------------------------------- */
/*                                  MAIN PAGE                                 */
/* -------------------------------------------------------------------------- */

export default function MyAccount() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));

  const [tab, setTab] = useState(0);
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = async (): Promise<Profile | null> => {
    try {
      const res = await getAPIData(endPoint.user.profile, {}, HTTP_METHODS.GET);
      if (res?.code === "0000") return res?.data;
      setError(res?.message || "Could not load your profile");
      return null;
    } catch (e: any) {
      setError(e?.message || "Could not load your profile");
      return null;
    }
  };

  const fetchOrders = async (): Promise<any[]> => {
    try {
      const res = await getAPIData(endPoint.order.list, {}, HTTP_METHODS.GET);
      if (res?.code === "0000") return res?.data ?? [];
      toast.error(res?.message || "Could not load your orders");
      return [];
    } catch (e: any) {
      toast.error(e?.message || "Could not load your orders");
      return [];
    }
  };

  const loadAccountData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [profileData, ordersData] = await Promise.all([
      fetchProfile(),
      fetchOrders(),
    ]);
    if (profileData) setProfile({ ...EMPTY_PROFILE, ...profileData });
    setOrders(ordersData);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const saveProfile = async () => {
    setSaving(true);
    try {
      const res = await getAPIData(
        endPoint.user.update,
        profile,
        HTTP_METHODS.PUT,
      );
      if (res?.code === "0000") {
        toast.success(res?.message || "Profile updated");
        if (res?.data) setProfile({ ...EMPTY_PROFILE, ...res.data });
      } else {
        toast.error(res?.message || "Something went wrong");
      }
    } catch (e: any) {
      toast.error(e?.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={8}>
        <CircularProgress sx={{ color: BRAND }} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box maxWidth={500} mx="auto" mt={6} px={2}>
        <Alert
          severity="warning"
          variant="outlined"
          action={
            <Button color="inherit" size="small" onClick={loadAccountData}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      </Box>
    );
  }

  return (
    <Box
      maxWidth="lg"
      mx="auto"
      mt={{ xs: 2, md: 4 }}
      mb={4}
      px={{ xs: 1.5, sm: 2 }}
    >
      <Grid container spacing={{ xs: 2, md: 3 }} alignItems="flex-start">
        {/* ------------------------------ SIDEBAR ----------------------------- */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card
            sx={{
              ...cardSx,
              position: { md: "sticky" },
              top: { md: 16 },
              overflow: "hidden",
            }}
          >
            <CardContent
              sx={{
                display: "flex",
                flexDirection: { xs: "row", md: "column" },
                alignItems: "center",
                gap: { xs: 1.5, md: 1 },
                textAlign: { xs: "left", md: "center" },
                py: { xs: 1.5, md: 3 },
              }}
            >
              <Avatar
                sx={{
                  width: { xs: 44, md: 72 },
                  height: { xs: 44, md: 72 },
                  bgcolor: BRAND,
                  color: "#fff",
                  fontSize: { xs: 18, md: 28 },
                }}
              >
                {profile.fullName?.trim()?.charAt(0)?.toUpperCase() || (
                  <Person />
                )}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                {profile.fullName && (
                  <Typography variant="subtitle1" fontWeight={600} noWrap>
                    {profile.fullName}
                  </Typography>
                )}
                <Typography
                  variant="body2"
                  color="text.secondary"
                  noWrap
                  sx={{ maxWidth: "100%" }}
                >
                  {profile.email}
                </Typography>
              </Box>
            </CardContent>
            <Divider />
            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              orientation={isDesktop ? "vertical" : "horizontal"}
              variant="fullWidth"
              aria-label="Account sections"
              sx={{
                "& .MuiTabs-indicator": isDesktop
                  ? { left: 0, right: "auto", width: 3, backgroundColor: BRAND }
                  : { backgroundColor: BRAND, height: 3 },
                "& .MuiTab-root.Mui-selected": {
                  backgroundColor: "action.hover",
                },
              }}
            >
              <Tab
                icon={<Person />}
                iconPosition="start"
                label="Profile"
                sx={tabSx}
              />
              <Tab
                icon={<LocationOn />}
                iconPosition="start"
                label="Addresses"
                sx={tabSx}
              />
              <Tab
                icon={<ShoppingBag />}
                iconPosition="start"
                label="Orders"
                sx={tabSx}
              />
            </Tabs>
          </Card>
        </Grid>

        {/* ------------------------------ CONTENT ----------------------------- */}
        <Grid size={{ xs: 12, md: 8 }}>
          {tab === 0 && (
            <ProfileTab
              profile={profile}
              setProfile={setProfile}
              onSave={saveProfile}
              saving={saving}
            />
          )}
          {tab === 1 && <AddressTab />}
          {tab === 2 && <OrdersTab orders={orders} />}
        </Grid>
      </Grid>
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 PROFILE TAB                                */
/* -------------------------------------------------------------------------- */
// NOTE: defined at module level on purpose. Declared inside MyAccount, React
// treats it as a brand-new component type on every render and remounts it,
// which drops input focus after each keystroke.

interface ProfileTabProps {
  profile: Profile;
  setProfile: React.Dispatch<React.SetStateAction<Profile>>;
  onSave: () => void;
  saving: boolean;
}

function ProfileTab({ profile, setProfile, onSave, saving }: ProfileTabProps) {
  const update = (field: keyof Profile, value: string) =>
    setProfile((prev) => ({ ...prev, [field]: value }));

  const radio = (
    <Radio size="small" sx={{ "&.Mui-checked": { color: BRAND } }} />
  );

  return (
    <Card sx={cardSx}>
      <Box sx={{ px: { xs: 2, sm: 3 }, py: 2.5 }}>
        <Typography variant="h6" fontWeight={700}>
          Account details
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage your personal information
        </Typography>
      </Box>
      <Divider />

      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Grid container spacing={{ xs: 2, sm: 3 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              label="Full name"
              autoComplete="name"
              value={profile.fullName || ""}
              onChange={(e) => update("fullName", e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <AccountCircle htmlColor={BRAND} fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
              sx={inputSx}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl component="fieldset">
              <FormLabel
                component="legend"
                sx={{ fontSize: "0.8rem", color: "text.secondary" }}
              >
                Gender
              </FormLabel>
              <RadioGroup
                row
                value={profile.gender || ""}
                onChange={(_, value) => update("gender", value)}
              >
                <FormControlLabel value="MALE" control={radio} label="Male" />
                <FormControlLabel
                  value="FEMALE"
                  control={radio}
                  label="Female"
                />
                <FormControlLabel
                  value="OTHERS"
                  control={radio}
                  label="Others"
                />
              </RadioGroup>
            </FormControl>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              label="Email address"
              value={profile.email || ""}
              disabled
              helperText="Email cannot be changed"
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Email fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{
                ...inputSx,
                "& .MuiOutlinedInput-root.Mui-disabled": {
                  backgroundColor: "action.hover",
                },
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              size="small"
              label="Mobile number"
              type="tel"
              autoComplete="tel"
              value={profile.phone || ""}
              onChange={(e) => update("phone", e.target.value)}
              slotProps={{
                htmlInput: { inputMode: "tel", maxLength: 15 },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Phone htmlColor={BRAND} fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
              sx={inputSx}
            />
          </Grid>
        </Grid>

        <Box sx={{ mt: 4, textAlign: { xs: "center", sm: "right" } }}>
          <Button
            variant="contained"
            size="small"
            fullWidth={false}
            disabled={saving}
            startIcon={
              saving ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <SaveOutlined />
              )
            }
            onClick={onSave}
            sx={{
              width: { xs: "100%", sm: "auto" },
              backgroundColor: BRAND,
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 600,
              boxShadow: "none",
              "&:hover": {
                backgroundColor: BRAND,
                opacity: 0.9,
                boxShadow: "none",
              },
            }}
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                                ADDRESS TAB                                 */
/* -------------------------------------------------------------------------- */

function AddressTab() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isUpdate, setIsUpdate] = useState(false);
  const [selected, setSelected] = useState<Address>(EMPTY_ADDRESS);

  const fetchAddresses = useCallback(async () => {
    try {
      const res = await getAPIData(endPoint.address.list, {}, HTTP_METHODS.GET);
      if (res?.code === "0000") setAddresses(res?.data ?? []);
      else toast.error(res?.message || "Failed to fetch addresses");
    } catch (e: any) {
      toast.error(e?.message || "Failed to fetch addresses");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  const handleChange = (field: keyof Address, value: any) =>
    setSelected((prev) => ({ ...prev, [field]: value }));

  const openModal = (address: Address = EMPTY_ADDRESS, update = false) => {
    setSelected({
      ...EMPTY_ADDRESS,
      ...address,
      addressType: addressTypeKey(address?.addressType),
    });
    setIsUpdate(update);
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setIsUpdate(false);
    setSelected(EMPTY_ADDRESS);
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      let res;
      if (isUpdate) {
        res = await getAPIData(
          endPoint.address.update,
          selected,
          HTTP_METHODS.PUT,
        );
      } else {
        const { id, ...data } = selected;
        res = await getAPIData(
          endPoint.address.create,
          data,
          HTTP_METHODS.POST,
        );
      }
      if (res?.code === "0000") {
        closeModal();
        fetchAddresses();
      } else {
        toast.error(res?.message || "Something went wrong");
      }
    } catch (e: any) {
      toast.error(e?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteAddress = async (addressId: string) => {
    if (!window.confirm("Delete this address?")) return;
    try {
      const res = await getAPIData(
        `${endPoint.address.delete}?id=${addressId}`,
        {},
        HTTP_METHODS.DELETE,
      );
      if (res?.code === "0000") {
        toast.success(res?.message || "Address deleted");
        fetchAddresses();
      } else {
        toast.error(res?.message || "Something went wrong");
      }
    } catch (e: any) {
      toast.error(e?.message || "Something went wrong");
    }
  };

  const canSubmit =
    !!selected.addressLine1.trim() &&
    !!selected.city.trim() &&
    !!selected.state.trim() &&
    !!selected.pinCode.trim();

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={8}>
        <CircularProgress sx={{ color: BRAND }} />
      </Box>
    );
  }

  return (
    <Card sx={cardSx}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ px: { xs: 2, sm: 3 }, py: 2 }}
      >
        <Typography variant="h6" fontWeight={700}>
          Saved addresses
        </Typography>
        <Button
          variant="outlined"
          size="small"
          onClick={() => openModal()}
          sx={{
            textTransform: "none",
            borderRadius: 2,
            color: BRAND,
            borderColor: BRAND,
          }}
        >
          Add address
        </Button>
      </Stack>
      <Divider />

      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        {addresses.length ? (
          <Grid container spacing={2}>
            {addresses.map((addr) => (
              <Grid key={addr.id} size={{ xs: 12, lg: 6 }}>
                <Box
                  sx={{
                    // height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1,
                    p: 2,
                    borderRadius: 2,
                    border: "1px solid",
                    // borderColor: addr.default ? BRAND : "divider",
                    borderColor: "divider",
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip
                      size="small"
                      label={addressTypeLabel(addr.addressType)}
                      sx={{
                        backgroundColor: BRAND,
                        color: "#fff",
                        borderRadius: 1,
                      }}
                    />
                    {addr.default && (
                      <Chip
                        size="small"
                        variant="outlined"
                        label="Default"
                        sx={{ borderRadius: 1 }}
                      />
                    )}
                    <Box flex={1} />
                    <IconButton
                      sx={{ border: 1, borderRadius: "5px" }}
                      size="small"
                      aria-label="Edit address"
                      onClick={() => openModal(addr, true)}
                      color="warning"
                    >
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton
                      sx={{ border: 1, borderRadius: "5px" }}
                      size="small"
                      aria-label="Delete address"
                      color="error"
                      onClick={() => deleteAddress(addr.id)}
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  </Stack>

                  <Box sx={{ wordBreak: "break-word" }}>
                    <Typography fontWeight={500}>
                      {[addr.addressLine1, addr.addressLine2]
                        .filter(Boolean)
                        .join(", ")}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {[addr.city, addr.state].filter(Boolean).join(", ")}
                      {addr.pinCode ? ` - ${addr.pinCode}` : ""}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            ))}
          </Grid>
        ) : (
          <Box textAlign="center" py={5}>
            <LocationOn sx={{ fontSize: 48, color: "text.disabled" }} />
            <Typography variant="subtitle1" mt={1}>
              No saved addresses
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Add an address to speed up checkout.
            </Typography>
            <Button
              variant="contained"
              onClick={() => openModal()}
              sx={{
                textTransform: "none",
                borderRadius: 2,
                backgroundColor: BRAND,
                boxShadow: "none",
              }}
            >
              Add address
            </Button>
          </Box>
        )}
      </CardContent>

      {/* Dialog gives focus trapping, scrolling and fullscreen on phones */}
      <Dialog
        open={isOpen}
        onClose={closeModal}
        fullScreen={isMobile}
        fullWidth
        maxWidth="sm"
        slotProps={{ paper: { sx: { borderRadius: isMobile ? 0 : 3 } } }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {isUpdate ? "Edit address" : "Add address"}
          <IconButton aria-label="Close" onClick={closeModal} edge="end">
            <Close />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          <Grid container spacing={2} sx={{ pt: 0.5 }}>
            <Grid size={12}>
              <TextField
                fullWidth
                size="small"
                required
                label="Address line 1"
                autoComplete="address-line1"
                value={selected.addressLine1}
                onChange={(e) => handleChange("addressLine1", e.target.value)}
              />
            </Grid>
            <Grid size={12}>
              <TextField
                fullWidth
                size="small"
                label="Address line 2"
                autoComplete="address-line2"
                value={selected.addressLine2}
                onChange={(e) => handleChange("addressLine2", e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                required
                label="City"
                autoComplete="address-level2"
                value={selected.city}
                onChange={(e) => handleChange("city", e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                required
                label="State"
                autoComplete="address-level1"
                value={selected.state}
                onChange={(e) => handleChange("state", e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Country"
                autoComplete="country-name"
                value={selected.country}
                onChange={(e) => handleChange("country", e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                required
                label="PIN code"
                autoComplete="postal-code"
                value={selected.pinCode}
                onChange={(e) => handleChange("pinCode", e.target.value)}
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl>
                <FormLabel sx={{ fontSize: "0.8rem" }}>Address type</FormLabel>
                <RadioGroup
                  row
                  value={selected.addressType}
                  onChange={(e) => handleChange("addressType", e.target.value)}
                >
                  <FormControlLabel
                    value="HOME"
                    control={
                      <Radio
                        size="small"
                        sx={{
                          color: "var(--secondary-color)", // unchecked
                          "&.Mui-checked": {
                            color: "black", // checked
                          },
                        }}
                      />
                    }
                    label="Home"
                  />
                  <FormControlLabel
                    value="WORK"
                    control={
                      <Radio
                        size="small"
                        sx={{
                          color: "var(--secondary-color)", // unchecked
                          "&.Mui-checked": {
                            color: "black", // checked
                          },
                        }}
                      />
                    }
                    label="Work"
                  />
                </RadioGroup>
              </FormControl>
            </Grid>
            <Grid
              size={{ xs: 12, sm: 6 }}
              sx={{ display: "flex", alignItems: "flex-end" }}
            >
              <FormControlLabel
                label="Set as default"
                control={
                  <Checkbox
                    sx={{
                      color: "var(--secondary-color)", // unchecked
                      "&.Mui-checked": {
                        color: "black", // checked
                      },
                    }}
                    size="small"
                    checked={selected.default}
                    onChange={(e) => handleChange("default", e.target.checked)}
                  />
                }
              />
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={closeModal}
            sx={{ textTransform: "none" }}
            color="inherit"
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={submit}
            disabled={!canSubmit || submitting}
            sx={{
              textTransform: "none",
              borderRadius: 2,
              backgroundColor: BRAND,
              boxShadow: "none",
              "&:hover": {
                backgroundColor: BRAND,
                opacity: 0.9,
                boxShadow: "none",
              },
            }}
          >
            {submitting
              ? "Saving…"
              : isUpdate
                ? "Update address"
                : "Add address"}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 ORDERS TAB                                 */
/* -------------------------------------------------------------------------- */

const getStatusProps = (status?: string) => {
  switch (status?.toLowerCase()) {
    case "delivered":
    case "completed":
      return { color: "success", label: "Delivered" };
    case "processing":
    case "preparing":
    case "confirmed":
      return { color: "primary", label: "Processing" };
    case "shipped":
      return { color: "info", label: "Shipped" };
    case "cancelled":
      return { color: "error", label: "Cancelled" };
    case "pending":
      return { color: "warning", label: "Pending" };
    default:
      return { color: "default", label: status || "Unknown" };
  }
};

function OrdersTab({ orders }: { orders: any[] }) {
  const navigate = useNavigate();

  if (!orders?.length) {
    return (
      <Card
        sx={{
          ...cardSx,
          textAlign: "center",
          py: 8,
          px: 3,
          borderStyle: "dashed",
          backgroundColor: "grey.50",
        }}
      >
        <ShoppingBagOutlined
          sx={{ fontSize: 56, color: "text.disabled", mb: 1 }}
        />
        <Typography variant="h6" gutterBottom>
          No orders yet
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Orders you place will show up here.
        </Typography>
        <Button
          variant="contained"
          onClick={() => navigate("/")}
          sx={{
            textTransform: "none",
            borderRadius: 2,
            backgroundColor: BRAND,
            boxShadow: "none",
          }}
        >
          Start shopping
        </Button>
      </Card>
    );
  }

  const currency = Constant.CURRENCY[Constant.PRIAMRY_CURRENCY].SYMBOL;

  return (
    <Card sx={cardSx}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ px: { xs: 2, sm: 3 }, py: 2 }}
      >
        <Typography variant="h6" fontWeight={700}>
          My orders
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {orders.length} {orders.length === 1 ? "order" : "orders"}
        </Typography>
      </Stack>
      <Divider />

      <CardContent sx={{ p: { xs: 1.5, sm: 3 } }}>
        <Stack spacing={1.5}>
          {orders.map((order: any) => {
            const status = getStatusProps(order?.orderStatus?.label);
            const image = order?.images?.[0];

            return (
              <Box
                key={order?.id}
                role="link"
                tabIndex={0}
                onClick={() => navigate(`/order/${order.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/order/${order.id}`);
                  }
                }}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: { xs: 1.5, sm: 2 },
                  p: { xs: 1.5, sm: 2 },
                  borderRadius: 2,
                  border: "1px solid",
                  borderColor: "divider",
                  cursor: "pointer",
                  transition: "border-color 0.15s",
                  "&:hover, &:focus-visible": {
                    borderColor: BRAND,
                    outline: "none",
                  },
                }}
              >
                {/* Thumbnail */}
                <Box
                  sx={{
                    flexShrink: 0,
                    width: { xs: 52, sm: 64 },
                    height: { xs: 52, sm: 64 },
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 1,
                    overflow: "hidden",
                    backgroundColor: "grey.100",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {image ? (
                    <Box
                      component="img"
                      src={image}
                      alt=""
                      loading="lazy"
                      sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    <ShoppingBagOutlined sx={{ color: "text.disabled" }} />
                  )}
                </Box>

                {/* Details */}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    flexWrap="wrap"
                  >
                    <Typography variant="subtitle1" fontWeight={600} noWrap>
                      {currency}
                      {order.totalAmount}
                    </Typography>
                    <Chip
                      label={status.label}
                      size="small"
                      color={status.color as any}
                      sx={{ fontWeight: 500, borderRadius: "6px" }}
                    />
                  </Stack>
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.5}
                    mt={0.5}
                  >
                    <AccessTime
                      sx={{ fontSize: 14, color: "text.secondary" }}
                    />
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {order.date || "Recently placed"}
                    </Typography>
                  </Stack>
                </Box>

                <ChevronRight
                  fontSize="small"
                  sx={{ color: "text.secondary", flexShrink: 0 }}
                />
              </Box>
            );
          })}
        </Stack>
      </CardContent>
    </Card>
  );
}
