import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  TextField,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Chip,
  Stack,
  IconButton,
} from "@mui/material";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import CloseIcon from "@mui/icons-material/Close";
import Constant from "@/config/Constant";

interface FilterSidebarProps {
  filters: Record<string, any>;
  onFilterChange: (filters: Partial<Record<string, any>>) => void;
  onReset: () => void;
  categories?: any[];
  subCategories?: any[];
  brands?: string[];
  onClose?: () => void; // for mobile drawer
}

const FilterSidebar: React.FC<FilterSidebarProps> = ({
  filters,
  onFilterChange,
  onReset,
  categories = [],
  subCategories = [],
  brands = [],
  onClose,
}) => {
  const [localMinPrice, setLocalMinPrice] = useState(filters.minPrice ?? "");
  const [localMaxPrice, setLocalMaxPrice] = useState(filters.maxPrice ?? "");

  // Sync local price inputs when parent filters change (e.g. on reset or url change)
  useEffect(() => {
    setLocalMinPrice(filters.minPrice ?? "");
  }, [filters.minPrice]);

  useEffect(() => {
    setLocalMaxPrice(filters.maxPrice ?? "");
  }, [filters.maxPrice]);

  const handleApplyPrice = () => {
    onFilterChange({
      minPrice: localMinPrice === "" ? "" : Number(localMinPrice),
      maxPrice: localMaxPrice === "" ? "" : Number(localMaxPrice),
    });
  };

  const handlePriceKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleApplyPrice();
    }
  };

  // Count active filters
  const activeFilterCount = [
    filters.categoryId,
    filters.subcategoryId,
    filters.brand,
    filters.minPrice !== "" && filters.minPrice !== undefined && filters.minPrice !== null,
    filters.maxPrice !== "" && filters.maxPrice !== undefined && filters.maxPrice !== null,
  ].filter(Boolean).length;

  const currencySymbol =
    Constant?.CURRENCY?.[Constant?.PRIAMRY_CURRENCY]?.SYMBOL || "$";

  return (
    <Box
      sx={{
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2,
        p: 2.5,
        bgcolor: "background.paper",
        height: "fit-content",
        top: 24,
        position: { xs: "static", sm: "sticky" },
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 1,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography variant="h6" fontWeight={700}>
            Filters
          </Typography>
          {activeFilterCount > 0 && (
            <Chip
              label={activeFilterCount}
              size="small"
              color="primary"
              sx={{ height: 20, minWidth: 20, fontWeight: "bold" }}
            />
          )}
        </Box>
        {onClose && (
          <IconButton size="small" onClick={onClose} sx={{ display: { sm: "none" } }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        )}
      </Box>

      {/* Active filter chips */}
      {activeFilterCount > 0 && (
        <Stack direction="row" flexWrap="wrap" gap={0.5} sx={{ my: 1.5 }}>
          {filters.categoryId && (
            <Chip
              size="small"
              label={
                categories.find((c) => String(c.id) === String(filters.categoryId))
                  ?.name || "Category"
              }
              onDelete={() =>
                onFilterChange({ categoryId: "", subcategoryId: "" })
              }
            />
          )}
          {filters.subcategoryId && (
            <Chip
              size="small"
              label={
                subCategories.find(
                  (sc) => String(sc.id) === String(filters.subcategoryId),
                )?.name || "Subcategory"
              }
              onDelete={() => onFilterChange({ subcategoryId: "" })}
            />
          )}
          {filters.brand && (
            <Chip
              size="small"
              label={`Brand: ${filters.brand}`}
              onDelete={() => onFilterChange({ brand: "" })}
            />
          )}
          {(filters.minPrice || filters.maxPrice) && (
            <Chip
              size="small"
              label={`${currencySymbol}${filters.minPrice || 0} - ${
                filters.maxPrice ? `${currencySymbol}${filters.maxPrice}` : "Any"
              }`}
              onDelete={() => {
                setLocalMinPrice("");
                setLocalMaxPrice("");
                onFilterChange({ minPrice: "", maxPrice: "" });
              }}
            />
          )}
        </Stack>
      )}

      <Divider sx={{ my: 2 }} />

      {/* Category Filter */}
      <FormControl fullWidth size="small" sx={{ mb: 2 }}>
        <InputLabel id="category-filter-label">Category</InputLabel>
        <Select
          labelId="category-filter-label"
          value={filters.categoryId || ""}
          label="Category"
          onChange={(e) =>
            onFilterChange({
              categoryId: e.target.value,
              subcategoryId: "", // reset subcategory on category change
            })
          }
        >
          <MenuItem value="">All Categories</MenuItem>
          {(categories || []).map((category) => (
            <MenuItem key={category?.id} value={category?.id}>
              {category?.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {/* Subcategory Filter */}
      <FormControl
        fullWidth
        size="small"
        sx={{ mb: 2 }}
        disabled={!filters.categoryId || (subCategories || []).length === 0}
      >
        <InputLabel id="subcategory-filter-label">Subcategory</InputLabel>
        <Select
          labelId="subcategory-filter-label"
          value={filters.subcategoryId || ""}
          label="Subcategory"
          onChange={(e) => onFilterChange({ subcategoryId: e.target.value })}
        >
          <MenuItem value="">All Subcategories</MenuItem>
          {(subCategories || []).map((subCategory) => (
            <MenuItem key={subCategory?.id} value={subCategory?.id}>
              {subCategory?.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {/* Brand Filter */}
      <FormControl fullWidth size="small" sx={{ mb: 2 }}>
        <InputLabel id="brand-filter-label">Brand</InputLabel>
        <Select
          labelId="brand-filter-label"
          value={filters.brand || ""}
          label="Brand"
          onChange={(e) => onFilterChange({ brand: e.target.value })}
        >
          <MenuItem value="">All Brands</MenuItem>
          {(brands || []).map((brand) => (
            <MenuItem key={brand} value={brand}>
              {brand}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {/* Price Range */}
      <Typography variant="subtitle2" fontWeight={600} gutterBottom sx={{ mt: 1 }}>
        Price Range ({currencySymbol})
      </Typography>
      <Box sx={{ display: "flex", gap: 1, mb: 1 }}>
        <TextField
          fullWidth
          size="small"
          label="Min"
          type="number"
          value={localMinPrice}
          onChange={(e) => setLocalMinPrice(e.target.value)}
          onKeyDown={handlePriceKeyDown}
          slotProps={{ htmlInput: { min: 0 } }}
        />
        <TextField
          fullWidth
          size="small"
          label="Max"
          type="number"
          value={localMaxPrice}
          onChange={(e) => setLocalMaxPrice(e.target.value)}
          onKeyDown={handlePriceKeyDown}
          slotProps={{ htmlInput: { min: 0 } }}
        />
      </Box>
      <Button
        variant="outlined"
        size="small"
        fullWidth
        sx={{ mb: 2, textTransform: "none" }}
        onClick={handleApplyPrice}
      >
        Apply Price
      </Button>

      <Divider sx={{ my: 2 }} />

      {/* Reset Button */}
      <Button
        variant="outlined"
        color="inherit"
        fullWidth
        startIcon={<RestartAltIcon />}
        sx={{
          textTransform: "none",
          fontWeight: 600,
          color: "text.secondary",
          borderColor: "divider",
          "&:hover": {
            borderColor: "error.main",
            color: "error.main",
          },
        }}
        onClick={() => {
          setLocalMinPrice("");
          setLocalMaxPrice("");
          onReset();
        }}
      >
        Reset All Filters
      </Button>
    </Box>
  );
};

export default FilterSidebar;
