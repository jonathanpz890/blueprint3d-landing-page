import { useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import * as THREE from "three";
import { useLanguage } from "../../context/LanguageContext";
import type { ProductStudio } from "../../types/productStudio";
import type { modelParts } from "./modelPose";
import { assignColorSection, colorSectionFor } from "./modelColors";
type Part = ReturnType<typeof modelParts>[number];
export function ColorPartsTable({
  value,
  onChange,
  parts,
}: {
  value: ProductStudio;
  onChange: (value: ProductStudio) => void;
  parts: Part[];
}) {
  const { language } = useLanguage();
  const he = language === "he";
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selection, setSelection] = useState<string[]>([]);
  const [destination, setDestination] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [selectionModel, setSelectionModel] = useState(value.model);
  if (selectionModel !== value.model) {
    setSelectionModel(value.model);
    setSelection([]);
  }
  const meshes = parts.filter((p) => p.node instanceof THREE.Mesh);
  const activeFilter =
    filter === "all" ||
    filter === "unassigned" ||
    value.options.some((o) => o.id === filter)
      ? filter
      : "all";
  const visible = meshes.filter(
    (p) =>
      `${p.label} ${p.key}`.toLowerCase().includes(search.toLowerCase()) &&
      (activeFilter === "all" ||
        (colorSectionFor(value.options, p)?.id || "unassigned") ===
          activeFilter),
  );
  const selected = selection.filter((key) => meshes.some((p) => p.key === key));
  const allChecked =
    visible.length > 0 && visible.every((p) => selected.includes(p.key));
  const someChecked = visible.some((p) => selected.includes(p.key));
  const assign = (keys: string[], id: string) =>
    onChange({
      ...value,
      options: assignColorSection(value.options, parts, keys, id || null),
    });
  return (
    <Box
      component="section"
      id="product-color-parts"
      sx={{
        scrollMarginTop: 220,
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2,
        overflow: "hidden",
        mt: 2,
      }}
    >
      <Box sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2 }}>
        <Typography variant="h6">
          {he
            ? "חלוקת חלקי המודל לאזורי צבע"
            : "Divide model parts into color sections"}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {he
            ? "בחרו אזור צבע לכל חלק, או סמנו כמה חלקים ושייכו אותם יחד. השיוך חל בכל זוויות המוצר."
            : "Choose a section for each part, or select several parts and assign them together. Assignments apply across all product views."}
        </Typography>
        <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
          <TextField
            size="small"
            label={he ? "חיפוש חלקי מודל" : "Search parts by name"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flex: "1 1 240px" }}
          />
          <TextField
            select
            size="small"
            label={he ? "סינון לפי אזור צבע" : "Filter by color section"}
            value={activeFilter}
            onChange={(e) => setFilter(e.target.value)}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="all">{he ? "כל החלקים" : "All parts"}</MenuItem>
            <MenuItem value="unassigned">
              {he ? "ללא שיוך" : "Unassigned"}
            </MenuItem>
            {value.options.map((o) => (
              <MenuItem key={o.id} value={o.id}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>
        </Box>
        <Box
          sx={{
            display: "flex",
            gap: 1,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <TextField
            size="small"
            label={he ? "שם אזור צבע חדש" : "New section name"}
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 160 } }}
          />
          <Button
            disabled={!newLabel.trim() || value.options.length >= 16}
            onClick={() => {
              onChange({
                ...value,
                options: [
                  ...value.options,
                  {
                    id: crypto.randomUUID(),
                    label: newLabel.trim(),
                    nodes: "*",
                    nodePaths: [],
                    colors: [],
                  },
                ],
              });
              setNewLabel("");
            }}
          >
            {he ? "הוספת אזור צבע" : "Add section"}
          </Button>
        </Box>
        <Box
          sx={{
            display: "flex",
            gap: 2,
            alignItems: "center",
            flexWrap: "wrap",
            p: 2,
            bgcolor: "background.default",
            borderRadius: 1,
          }}
        >
          <Typography variant="body2">
            {selected.length} {he ? "חלקים נבחרו" : "parts selected"}
          </Typography>
          <TextField
            select
            size="small"
            label={he ? "שיוך החלקים הנבחרים" : "Assign selected parts to"}
            value={
              value.options.some((o) => o.id === destination) ? destination : ""
            }
            onChange={(e) => setDestination(e.target.value)}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="">{he ? "ללא שיוך" : "Unassigned"}</MenuItem>
            {value.options.map((o) => (
              <MenuItem key={o.id} value={o.id}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="contained"
            disabled={!selected.length}
            onClick={() =>
              assign(
                selected,
                value.options.some((o) => o.id === destination)
                  ? destination
                  : "",
              )
            }
          >
            {he ? "החלת שיוך" : "Apply assignment"}
          </Button>
          <Button disabled={!selected.length} onClick={() => setSelection([])}>
            {he ? "ניקוי בחירה" : "Clear selection"}
          </Button>
        </Box>
      </Box>
      <TableContainer sx={{ maxHeight: 520 }}>
        <Table
          stickyHeader
          size="small"
          aria-label={he ? "חלוקת חלקים לצבעים" : "Part color assignments"}
        >
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox
                  checked={allChecked}
                  indeterminate={!allChecked && someChecked}
                  disabled={!visible.length}
                  slotProps={{
                    input: {
                      "aria-label": he
                        ? "בחירת כל החלקים המוצגים"
                        : "Select all visible parts",
                    },
                  }}
                  onChange={(_, checked) =>
                    setSelection(
                      checked
                        ? Array.from(
                            new Set([
                              ...selected,
                              ...visible.map((p) => p.key),
                            ]),
                          )
                        : selected.filter(
                            (key) => !visible.some((p) => p.key === key),
                          ),
                    )
                  }
                />
              </TableCell>
              <TableCell>{he ? "חלק במודל" : "Model part"}</TableCell>
              <TableCell sx={{ minWidth: 200 }}>
                {he ? "אזור צבע" : "Color section"}
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.map((part) => {
              const owner = colorSectionFor(value.options, part);
              return (
                <TableRow
                  key={part.key}
                  hover
                  selected={selected.includes(part.key)}
                >
                  <TableCell padding="checkbox">
                    <Checkbox
                      checked={selected.includes(part.key)}
                      slotProps={{
                        input: {
                          "aria-label": `Select part ${part.label} (${part.key})`,
                        },
                      }}
                      onChange={(_, checked) =>
                        setSelection(
                          checked
                            ? [...selected, part.key]
                            : selected.filter((key) => key !== part.key),
                        )
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 600, overflowWrap: "anywhere" }}
                    >
                      {part.label}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      dir="ltr"
                    >
                      {part.key}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <TextField
                      select
                      size="small"
                      fullWidth
                      value={owner?.id || ""}
                      slotProps={{
                        select: { native: true },
                        htmlInput: {
                          "aria-label": `Color section for ${part.label} (${part.key})`,
                        },
                      }}
                      onChange={(e) => assign([part.key], e.target.value)}
                    >
                      <option value="">{he ? "ללא שיוך" : "Unassigned"}</option>
                      {value.options.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </TextField>
                  </TableCell>
                </TableRow>
              );
            })}
            {!visible.length && (
              <TableRow>
                <TableCell colSpan={3}>
                  <Typography sx={{ py: 3 }} color="text.secondary">
                    {!value.model
                      ? he
                        ? "טענו מודל כדי לראות את חלקיו"
                        : "Load a model to see its parts"
                      : !meshes.length
                        ? he
                          ? "טוען חלקי מודל…"
                          : "Loading model parts…"
                        : he
                          ? "לא נמצאו חלקים המתאימים לחיפוש"
                          : "No matching parts"}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: "block", p: 2 }}
      >
        {visible.length} / {meshes.length}{" "}
        {he
          ? "חלקים · שמרו את המוצר כדי לפרסם את השיוך"
          : "parts · Save the product to publish assignments"}
      </Typography>
    </Box>
  );
}
