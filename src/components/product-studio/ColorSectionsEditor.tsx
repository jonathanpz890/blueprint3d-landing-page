import { useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import * as THREE from "three";
import { useLanguage } from "../../context/LanguageContext";
import type { ProductStudio } from "../../types/productStudio";
import type { modelParts } from "./modelPose";
import { assignColorSection, colorSectionFor } from "./modelColors";
type Part = ReturnType<typeof modelParts>[number];
export function ColorSectionsEditor({
  value,
  onChange,
  parts,
  sectionId,
  onSection,
  colors,
  onPreviewColor,
  palette,
}: {
  value: ProductStudio;
  onChange: (value: ProductStudio) => void;
  parts: Part[];
  sectionId: string;
  onSection: (id: string) => void;
  colors: Record<string, string>;
  onPreviewColor: (id: string, color: string) => void;
  palette: { id: string; hex: string; nameEn: string; nameHe: string }[];
}) {
  const { language } = useLanguage();
  const he = language === "he";
  const [search, setSearch] = useState("");
  const meshes = parts.filter((p) => p.node instanceof THREE.Mesh);
  const section = value.options.find((o) => o.id === sectionId);
  const assigned = meshes.filter(
    (p) => colorSectionFor(value.options, p)?.id === sectionId,
  );
  const filtered = meshes.filter((p) =>
    `${p.label} ${p.key}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <Typography variant="h6">
        {he ? "חלוקת צבעים" : "Color sections"}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {he
          ? "בחרו אזור צבע וסמנו חלקים ברשימה או בלחיצה על המודל. לכל חלק אזור צבע אחד."
          : "Choose a section, then check parts below or click them on the model. Each mesh belongs to one color section."}
      </Typography>
      {value.options.length > 0 && (
        <TextField
          select
          size="small"
          label={he ? "אזור צבע פעיל" : "Active color section"}
          value={sectionId}
          onChange={(e) => onSection(e.target.value)}
        >
          {value.options.map((option) => (
            <MenuItem key={option.id} value={option.id}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      )}
      <Button
        disabled={value.options.length >= 16}
        onClick={() => {
          const id = crypto.randomUUID();
          onChange({
            ...value,
            options: [
              ...value.options,
              {
                id,
                label: he ? "אזור צבע חדש" : "New color section",
                nodes: "*",
                nodePaths: [],
                colors: [],
              },
            ],
          });
          onSection(id);
        }}
      >
        {he ? "+ הוספת אזור צבע" : "+ Add color section"}
      </Button>
      {section && (
        <>
          <TextField
            size="small"
            label={he ? "שם אזור הצבע" : "Color section name"}
            required
            value={section.label}
            onChange={(e) =>
              onChange({
                ...value,
                options: value.options.map((o) =>
                  o.id === sectionId ? { ...o, label: e.target.value } : o,
                ),
              })
            }
          />
          {palette.length > 0 && (
            <TextField
              select
              size="small"
              label={he ? "צבע לתצוגה מקדימה" : "Preview filament color"}
              value={colors[sectionId] || ""}
              onChange={(e) => onPreviewColor(sectionId, e.target.value)}
            >
              {palette
                .filter((f, i, a) => a.findIndex((v) => v.hex === f.hex) === i)
                .map((f) => (
                  <MenuItem key={f.id} value={f.hex}>
                    <Box
                      component="span"
                      sx={{
                        display: "inline-block",
                        width: 14,
                        height: 14,
                        bgcolor: f.hex,
                        borderRadius: "50%",
                        border: "1px solid #94a3b8",
                        mx: 1,
                      }}
                    />
                    {he ? f.nameHe : f.nameEn}
                  </MenuItem>
                ))}
            </TextField>
          )}
          <Typography variant="caption" color="text.secondary">
            {he
              ? "הצבע מיועד לתצוגה בלבד. הלקוחות בוחרים מצבעי הפילמנט הזמינים."
              : "Preview color only. Customers choose from available filament colors."}
          </Typography>
          <Typography variant="body2">
            {assigned.length} {he ? "חלקים באזור זה" : "parts in this section"}
          </Typography>
          <Box sx={{ display: "flex", gap: 1 }}>
            <Button
              disabled={!filtered.length}
              onClick={() =>
                onChange({
                  ...value,
                  options: assignColorSection(
                    value.options,
                    parts,
                    filtered.map((p) => p.key),
                    sectionId,
                  ),
                })
              }
            >
              {he ? "שיוך כל התוצאות" : "Assign all results"}
            </Button>
            <Button
              disabled={!assigned.length}
              onClick={() =>
                onChange({
                  ...value,
                  options: assignColorSection(
                    value.options,
                    parts,
                    assigned.map((p) => p.key),
                    null,
                  ),
                })
              }
            >
              {he ? "ניקוי האזור" : "Clear section"}
            </Button>
          </Box>
          <TextField
            size="small"
            label={he ? "חיפוש חלקים" : "Search model parts"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Box
            sx={{
              maxHeight: 340,
              overflowY: "auto",
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 1,
              p: 1,
            }}
          >
            {filtered.map((part) => {
              const owner = colorSectionFor(value.options, part);
              return (
                <FormControlLabel
                  key={part.key}
                  sx={{
                    display: "flex",
                    alignItems: "flex-start",
                    m: 0,
                    py: 0.5,
                  }}
                  control={
                    <Checkbox
                      size="small"
                      checked={owner?.id === sectionId}
                      slotProps={{
                        input: {
                          "aria-label": `Assign ${part.label} (${part.key}) to ${section.label}`,
                        },
                      }}
                      onChange={(_, checked) =>
                        onChange({
                          ...value,
                          options: assignColorSection(
                            value.options,
                            parts,
                            [part.key],
                            checked ? sectionId : null,
                          ),
                        })
                      }
                    />
                  }
                  label={
                    <Box>
                      <Typography
                        variant="body2"
                        sx={{ overflowWrap: "anywhere" }}
                      >
                        {part.label}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {owner?.label || (he ? "ללא שיוך" : "Unassigned")} ·{" "}
                        {part.key.slice(5)}
                      </Typography>
                    </Box>
                  }
                />
              );
            })}
            {!filtered.length && (
              <Typography variant="body2" color="text.secondary">
                {he ? "לא נמצאו חלקים" : "No matching meshes"}
              </Typography>
            )}
          </Box>
          <Button
            color="error"
            onClick={() => {
              onChange({
                ...value,
                options: assignColorSection(
                  value.options,
                  parts,
                  assigned.map((p) => p.key),
                  null,
                ).filter((o) => o.id !== sectionId),
              });
              onSection(
                value.options.find((o) => o.id !== sectionId)?.id || "",
              );
            }}
          >
            {he ? "מחיקת אזור צבע" : "Remove color section"}
          </Button>
        </>
      )}
    </>
  );
}
