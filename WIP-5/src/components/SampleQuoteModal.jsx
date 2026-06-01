import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Trash2,
  Printer,
  Check,
  Pipette,
  ListPlus,
  ChevronDown,
  ChevronRight,
  Scale,
  Truck,
  CreditCard,
  Wrench,
  FileText,
} from "lucide-react";
import Modal from "./Modal";
import InputField from "./InputField";
import {
  getDefaultTermStrings,
  getNonDefaultTermStrings,
  getGlobalTerms,
} from "../data/termsStorage";
import QuotePreview from "./QuotePreview";
import {
  getPresetKeys,
  computeTotals,
  generateQuoteId,
  getConfigForType,
} from "../data/QuotePresets";
import { computeLibraryItemAmount } from "../data/itemLibrary";
import { formatAmount } from "../utils/formatAmount";
import { assignCategoryNames } from "../utils/scopeNaming";
import { roomColor } from "../data/categoryColors";
import CategorySelect from "./CategorySelect";
import LibraryPickerModal from "./LibraryPickerModal";
import { getRoomDefaultDays } from "../data/scheduleConfig";

// ── Section Header ──────────────────────────────────────────────────────────
const SectionHeader = ({ children }) => (
  <h2 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-select-blue mb-3">
    <span className="w-0.5 h-3.5 bg-select-blue rounded-full shrink-0" />
    {children}
  </h2>
);

// ── Custom Checkbox ─────────────────────────────────────────────────────────
const SQCheckbox = ({
  checked,
  onChange,
  accent = "green",
  size = "normal",
}) => {
  const isGreen = accent === "green";
  const sizeClasses = size === "small" ? "h-3.5 w-3.5" : "h-4 w-4";
  const checkSize = size === "small" ? 9 : 11;
  const strokeW = size === "small" ? 3.5 : 3;
  return (
    <div className="relative inline-flex items-center">
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={onChange}
      />
      <div
        className={`shrink-0 rounded flex items-center justify-center border transition-all duration-200 cursor-pointer ${sizeClasses} ${
          checked
            ? isGreen
              ? "bg-emerald-600 border-emerald-600 hover:bg-emerald-700/90 text-white shadow-sm"
              : "bg-red-500/80 hover:bg-red-500 border-red-500/50 text-white shadow-sm"
            : "bg-white border-slate-300 text-transparent hover:border-slate-400"
        }`}
      >
        <Check size={checkSize} strokeWidth={strokeW} className="shrink-0" />
      </div>
    </div>
  );
};

// ── Helpers ──────────────────────────────────────────────────────────────────
// assignCategoryNames is now imported from ../utils/scopeNaming

// ── Category Terms Modal ────────────────────────────────────────────────────
// Displays inclusions and exclusions specifically for the selected category.
const SQCategoryTermsModal = ({
  category,
  currentInclusions,
  currentExclusions,
  onApply,
  onClose,
}) => {
  const globalTerms = getGlobalTerms(category);

  // We initialize selected inclusions/exclusions specifically for this category modal
  const [selectedInclusions, setSelectedInclusions] = useState(() =>
    globalTerms.inclusions
      .map((t) => t.text)
      .filter((text) => currentInclusions.includes(text)),
  );
  const [selectedExclusions, setSelectedExclusions] = useState(() =>
    globalTerms.exclusions
      .map((t) => t.text)
      .filter((text) => currentExclusions.includes(text)),
  );

  const toggleInclusion = (text) => {
    setSelectedInclusions((prev) =>
      prev.includes(text) ? prev.filter((i) => i !== text) : [...prev, text],
    );
  };

  const toggleExclusion = (text) => {
    setSelectedExclusions((prev) =>
      prev.includes(text) ? prev.filter((e) => e !== text) : [...prev, text],
    );
  };

  const categoryName =
    category === "STATUATORY"
      ? "Statutory"
      : category.charAt(0) + category.slice(1).toLowerCase();

  return (
    <Modal
      title={`${categoryName} Terms & Conditions`}
      subtitle={`Select inclusions and exclusions for the ${categoryName} category.`}
      onClose={onClose}
      maxWidth="max-w-[650px]"
      maxHeight="max-h-[90vh]"
      footer={
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-bordergray text-text-muted text-sm hover:bg-bg-soft transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onApply(selectedInclusions, selectedExclusions)}
            className="px-5 py-2 rounded-lg bg-select-blue text-white text-sm font-medium hover:bg-primary transition-all"
          >
            Apply ({selectedInclusions.length + selectedExclusions.length})
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-2">
        {/* Inclusions */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[11px] font-bold text-emerald-700 uppercase tracking-widest">
              Included
            </h3>
            {globalTerms.inclusions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const allSelected =
                    globalTerms.inclusions.length === selectedInclusions.length;
                  if (allSelected) {
                    setSelectedInclusions([]);
                  } else {
                    setSelectedInclusions(
                      globalTerms.inclusions.map((t) => t.text),
                    );
                  }
                }}
                className="text-[10px] text-select-blue font-semibold hover:underline cursor-pointer"
              >
                {globalTerms.inclusions.length === selectedInclusions.length
                  ? "Deselect All"
                  : "Select All"}
              </button>
            )}
          </div>
          {globalTerms.inclusions.length === 0 ? (
            <p className="text-[11px] text-text-subtle italic">
              No inclusions configured for this category.
            </p>
          ) : (
            <div className="max-h-[300px] overflow-y-auto space-y-2 border border-bordergray rounded-lg p-3 bg-bg-soft/20 scroll-hidden-bar">
              {globalTerms.inclusions.map((item, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-2.5 cursor-pointer group"
                >
                  <SQCheckbox
                    accent="green"
                    checked={selectedInclusions.includes(item.text)}
                    onChange={() => toggleInclusion(item.text)}
                  />
                  <span className="text-[11.5px] text-text-muted group-hover:text-textcolor transition-colors leading-tight pt-0.5 ml-1">
                    {item.text}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Exclusions */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[11px] font-bold text-red-600 uppercase tracking-widest">
              Not Included
            </h3>
            {globalTerms.exclusions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const allSelected =
                    globalTerms.exclusions.length === selectedExclusions.length;
                  if (allSelected) {
                    setSelectedExclusions([]);
                  } else {
                    setSelectedExclusions(
                      globalTerms.exclusions.map((t) => t.text),
                    );
                  }
                }}
                className="text-[10px] text-select-blue font-semibold hover:underline cursor-pointer"
              >
                {globalTerms.exclusions.length === selectedExclusions.length
                  ? "Deselect All"
                  : "Select All"}
              </button>
            )}
          </div>
          {globalTerms.exclusions.length === 0 ? (
            <p className="text-[11px] text-text-subtle italic">
              No exclusions configured for this category.
            </p>
          ) : (
            <div className="max-h-[300px] overflow-y-auto space-y-2 border border-bordergray rounded-lg p-3 bg-bg-soft/20 scroll-hidden-bar">
              {globalTerms.exclusions.map((item, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-2.5 cursor-pointer group"
                >
                  <SQCheckbox
                    accent="red"
                    checked={selectedExclusions.includes(item.text)}
                    onChange={() => toggleExclusion(item.text)}
                  />
                  <span className="text-[11.5px] text-text-muted group-hover:text-textcolor transition-colors leading-tight pt-0.5 ml-1">
                    {item.text}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

// ── Build initial data ──────────────────────────────────────────────────────
const buildSampleQuoteData = ({
  presetKey,
  recipient,
  defaultPropertyType,
  presetData,
}) => {
  const presetKeys = getPresetKeys();
  const defaultTerms = getDefaultTermStrings();
  const activePresetKey =
    presetKey ||
    (presetData?.presetKey && presetKeys.includes(presetData.presetKey)
      ? presetData.presetKey
      : presetKeys[0] || "2BHK");
  const activePropertyType =
    presetData?.propertyType || defaultPropertyType || "";
  const cfg = getConfigForType(activePresetKey, activePropertyType) || {};
  const quoteId = generateQuoteId();
  const createdAt = new Date().toISOString();
  const scopeItems = (cfg.scopeItems || []).map((s) => ({
    ...s,
    materials: s.materials ? s.materials.map((m) => ({ ...m })) : [],
  }));
  return {
    quoteId,
    createdAt,
    recipientName: recipient?.name || "",
    recipientEmail: recipient?.email || "",
    recipientPhone: recipient?.phone || "",
    propertyType: activePropertyType,
    sizeRange: presetData?.sizeRange || cfg.sizeRange || "",
    validityDays: presetData?.validityDays || 30,
    scopeItems,
    inclusions: [...(defaultTerms.inclusions || [])],
    exclusions: [...(defaultTerms.exclusions || [])],
    notes: presetData?.notes || "",
  };
};

const inferSQPresetKey = (presetData) => {
  const keys = getPresetKeys();
  if (presetData?.presetKey && keys.includes(presetData.presetKey))
    return presetData.presetKey;
  return keys.includes("2BHK") ? "2BHK" : keys[0];
};

// ════════════════════════════════════════════════════════════════════════════
// SampleQuoteModal — fully independent from QuoteModal / Proposal Form
// ════════════════════════════════════════════════════════════════════════════
const SampleQuoteModal = ({
  recipient,
  defaultPropertyType,
  presetData,
  onClose,
}) => {
  const [presetKey, setPresetKey] = useState(() =>
    inferSQPresetKey(presetData),
  );
  const [formData, setFormData] = useState(() =>
    buildSampleQuoteData({
      presetKey: inferSQPresetKey(presetData),
      recipient,
      defaultPropertyType,
      presetData,
    }),
  );

  // Terms
  const [termOptions, setTermOptions] = useState(() => {
    const defaults = getDefaultTermStrings();
    return {
      inclusions: Array.from(
        new Set([
          ...(defaults.inclusions || []),
          ...(formData.inclusions || []),
        ]),
      ),
      exclusions: Array.from(
        new Set([
          ...(defaults.exclusions || []),
          ...(formData.exclusions || []),
        ]),
      ),
    };
  });

  const CATEGORIES = useMemo(
    () => [
      { id: "STATUATORY", label: "Statutory", icon: Scale },
      { id: "DELIVERY", label: "Delivery", icon: Truck },
      { id: "PAYMENTS", label: "Payments", icon: CreditCard },
      { id: "TECHNICAL", label: "Technical", icon: Wrench },
      { id: "GENERAL", label: "General", icon: FileText },
    ],
    [],
  );

  const [selectedModalCategory, setSelectedModalCategory] =
    useState("STATUATORY");

  // Library picker + Add Conditions modal state
  const [libraryPickerOpen, setLibraryPickerOpen] = useState(false);
  const [addConditionsOpen, setAddConditionsOpen] = useState(false);

  const totals = useMemo(
    () => computeTotals(formData.scopeItems),
    [formData.scopeItems],
  );

  const [openGroups, setOpenGroups] = useState({});
  const toggleGroup = (room) => {
    setOpenGroups((prev) => ({ ...prev, [room]: !prev[room] }));
  };
  const isGroupOpen = (room) => openGroups[room] !== false;

  const groupedScope = useMemo(() => {
    const groups = [];
    const byRoom = new Map();
    const namedItems = assignCategoryNames(formData.scopeItems || []);
    namedItems.forEach((item, idx) => {
      const room = item._displayCategory || item.area || "Unassigned";
      if (!byRoom.has(room)) {
        const g = { room, rows: [], total: 0 };
        byRoom.set(room, g);
        groups.push(g);
      }
      const g = byRoom.get(room);
      g.rows.push({ item, idx });
      g.total += Number(item.amount) || 0;
    });
    return groups;
  }, [formData.scopeItems]);

  const updateField = (name, value) => {
    setFormData((p) => ({ ...p, [name]: value }));
  };

  const toggleInclusion = (item) => {
    setFormData((prev) => ({
      ...prev,
      inclusions: prev.inclusions.includes(item)
        ? prev.inclusions.filter((i) => i !== item)
        : [...prev.inclusions, item],
    }));
  };

  const toggleExclusion = (item) => {
    setFormData((prev) => ({
      ...prev,
      exclusions: prev.exclusions.includes(item)
        ? prev.exclusions.filter((e) => e !== item)
        : [...prev.exclusions, item],
    }));
  };

  const updateScope = (idx, key, value) => {
    setFormData((p) => ({
      ...p,
      scopeItems: p.scopeItems.map((s, i) =>
        i === idx ? { ...s, [key]: value } : s,
      ),
    }));
  };

  // Pick from Library — maps library item to scope row shape (same as QuoteModal)
  const handleLibraryPick = (lib) => {
    const days =
      lib.days != null && lib.days !== ""
        ? lib.days
        : getRoomDefaultDays(lib.category);
    const newRow = {
      area: lib.description || "",
      description: lib.spec || "",
      amount: computeLibraryItemAmount(lib),
      days,
      materials: lib.materials ? lib.materials.map((m) => ({ ...m })) : [],
    };
    setFormData((p) => ({
      ...p,
      scopeItems: [newRow, ...p.scopeItems],
    }));
    setLibraryPickerOpen(false);
  };

  const removeScopeRow = (idx) => {
    setFormData((p) => ({
      ...p,
      scopeItems: p.scopeItems.filter((_, i) => i !== idx),
    }));
  };

  const updateMaterial = (scopeIdx, matIdx, key, value) => {
    setFormData((p) => ({
      ...p,
      scopeItems: p.scopeItems.map((s, i) =>
        i === scopeIdx
          ? {
              ...s,
              materials: (s.materials || []).map((m, j) =>
                j === matIdx ? { ...m, [key]: value } : m,
              ),
            }
          : s,
      ),
    }));
  };

  const removeMaterial = (scopeIdx, matIdx) => {
    setFormData((p) => ({
      ...p,
      scopeItems: p.scopeItems.map((s, i) =>
        i === scopeIdx
          ? {
              ...s,
              materials: (s.materials || []).filter((_, j) => j !== matIdx),
            }
          : s,
      ),
    }));
  };

  // Build preview quote object
  const buildPreviewQuote = () => ({
    quoteId: formData.quoteId,
    presetKey,
    recipientName: formData.recipientName,
    recipientEmail: formData.recipientEmail,
    recipientPhone: formData.recipientPhone,
    propertyType: formData.propertyType,
    sizeRange: formData.sizeRange,
    validityDays: Number(formData.validityDays) || 30,
    scopeItems: formData.scopeItems,
    inclusions: formData.inclusions,
    exclusions: formData.exclusions,
    notes: formData.notes,
    createdAt: formData.createdAt,
    subtotal: totals.subtotal,
    gst: totals.gst,
    grandTotal: totals.grandTotal,
  });

  const handlePrint = () => window.print();

  const previewQuote = buildPreviewQuote();

  const footer = (
    <div className="flex flex-wrap justify-between items-center gap-3 modal-no-print">
      <button
        type="button"
        onClick={onClose}
        className="px-5 py-2.5 rounded-lg border border-border text-sm font-medium text-text-muted hover:bg-bg-soft transition-all"
      >
        Close
      </button>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handlePrint}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-border text-sm font-medium text-text hover:bg-bg-soft transition-all"
        >
          <Printer size={14} /> Print / Save PDF
        </button>
      </div>
    </div>
  );

  return (
    <Modal
      title="Sample Quote"
      subtitle="Preview quote with scope from Proposal Master. Edit scope, preview, then print."
      onClose={onClose}
      footer={footer}
      maxWidth="max-w-[1100px]"
      maxHeight="max-h-[95vh]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-6">
        {/* ── Form pane ── */}
        <div className="modal-no-print">
          {/* Property Preset (read-only display) */}
          <div className="mb-5">
            <SectionHeader>Property Preset</SectionHeader>
            <div className="rounded-xl border border-border bg-bg-soft px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-[14px] font-bold text-text">
                  {presetKey.replace(/^(\d+)(BHK)$/i, "$1 BHK")}
                  {formData.propertyType ? ` / ${formData.propertyType}` : ""}
                </p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  {formData.sizeRange || ""}
                </p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-subtle">
                Sample Quote
              </span>
            </div>
          </div>

          <div className="border-t border-border my-5" />

          {/* Recipient info (read-only) */}
          <div className="mb-5">
            <SectionHeader>Client Details</SectionHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-bordergray bg-bg-soft px-3 py-2">
                <p className="text-[9px] font-bold uppercase text-text-subtle tracking-wider mb-0.5">
                  Name
                </p>
                <p className="text-[12px] font-semibold text-textcolor">
                  {formData.recipientName || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-bordergray bg-bg-soft px-3 py-2">
                <p className="text-[9px] font-bold uppercase text-text-subtle tracking-wider mb-0.5">
                  Phone
                </p>
                <p className="text-[12px] font-semibold text-textcolor">
                  {formData.recipientPhone || "—"}
                </p>
              </div>
            </div>
            <div className="mt-2 rounded-lg border border-bordergray bg-bg-soft px-3 py-2">
              <p className="text-[9px] font-bold uppercase text-text-subtle tracking-wider mb-0.5">
                Email
              </p>
              <p className="text-[12px] font-semibold text-textcolor">
                {formData.recipientEmail || "—"}
              </p>
            </div>
          </div>

          <div className="border-t border-border my-5" />

          {/* ── Scope of Work (editable — matches Proposal Form exactly) ── */}
          <div className="mb-5">
            <div className="flex justify-between items-center mb-3">
              <SectionHeader>Scope of Work</SectionHeader>
              <button
                type="button"
                onClick={() => setLibraryPickerOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-select-blue/30 bg-active-bg/40 text-select-blue text-[11px] font-semibold hover:bg-active-bg transition-all -mt-3"
              >
                <Pipette size={12} /> Pick from Library
              </button>
            </div>
            <div className="space-y-4">
              {groupedScope.map((group) => {
                const roomColorObj = roomColor(group.room.split(" ")[0]);
                const groupOpen = isGroupOpen(group.room);
                return (
                  <div
                    key={group.room}
                    className="border border-bordergray rounded-xl bg-white overflow-hidden shadow-sm"
                  >
                    {/* Accordion Header */}
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.room)}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 bg-bg-soft/40 hover:bg-bg-soft/70 transition-colors cursor-pointer border-b border-bordergray"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {groupOpen ? (
                          <ChevronDown
                            size={13}
                            className="text-text-muted shrink-0"
                          />
                        ) : (
                          <ChevronRight
                            size={13}
                            className="text-text-muted shrink-0"
                          />
                        )}
                        <span
                          className={`h-2.5 w-2.5 rounded-full shrink-0 ${roomColorObj.dot}`}
                        />
                        <h4 className="text-[12px] font-bold text-textcolor uppercase tracking-wide truncate">
                          {group.room}
                        </h4>
                        <span className="text-[10px] font-semibold text-text-muted bg-bg-soft px-1.5 py-0.5 rounded-md border border-bordergray">
                          {group.rows.length}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-textcolor tabular-nums shrink-0">
                        {formatAmount(group.total)}
                      </span>
                    </button>

                    {/* Accordion Content */}
                    {groupOpen && (
                      <div className="p-3 space-y-3 bg-white">
                        {group.rows.map(({ item, idx }) => (
                          <div
                            key={idx}
                            className="rounded-lg border border-border bg-bg-soft/30 p-2 space-y-2"
                          >
                            <div className="grid grid-cols-[1fr_1.5fr_110px_28px] gap-2 items-start">
                              <CategorySelect
                                value={item.area}
                                onChange={(v) => updateScope(idx, "area", v)}
                                placeholder="Room…"
                                disabled={true}
                                className="bg-bg-soft border border-bordergray text-[11px] text-text-muted rounded-md px-2 py-2 w-full cursor-not-allowed focus:outline-none"
                              />
                              <input
                                type="text"
                                value={item.description}
                                readOnly={true}
                                placeholder="Description"
                                className="bg-bg-soft border border-bordergray text-[11px] text-text-muted rounded-md px-2 py-2 w-full cursor-not-allowed focus:outline-none"
                              />
                              <input
                                type="number"
                                value={item.amount}
                                readOnly={true}
                                placeholder="₹"
                                className="bg-bg-soft border border-bordergray text-[11px] text-text-muted rounded-md px-2 py-2 w-full cursor-not-allowed focus:outline-none text-right"
                              />
                              <button
                                type="button"
                                onClick={() => removeScopeRow(idx)}
                                className="h-8 w-7 flex items-center justify-center rounded-md text-text-subtle hover:text-red-500 hover:bg-red-50 transition-colors"
                                title="Remove row"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>

                            {/* Material specs — read-only in Sample Quote */}
                            {(item.materials || []).length > 0 && (
                              <div className="pl-3 border-l-2 border-select-blue/30 space-y-1.5">
                                {item.materials.map((m, mIdx) => (
                                  <div
                                    key={mIdx}
                                    className="grid grid-cols-[100px_1fr] gap-2 items-center"
                                  >
                                    <input
                                      type="text"
                                      value={m.name}
                                      readOnly={true}
                                      placeholder="Plywood"
                                      className="bg-bg-soft border border-bordergray text-[10px] text-text-muted rounded-md px-2 py-1.5 w-full cursor-not-allowed focus:outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={m.spec}
                                      readOnly={true}
                                      placeholder="BWP 19mm"
                                      className="bg-bg-soft border border-bordergray text-[10px] text-text-muted rounded-md px-2 py-1.5 w-full cursor-not-allowed focus:outline-none"
                                    />
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex justify-end gap-4 text-[12px]">
              <span className="text-text-muted">
                Subtotal:{" "}
                <span className="font-bold text-text">
                  {formatAmount(totals.subtotal)}
                </span>
              </span>
              <span className="text-text-muted">
                GST:{" "}
                <span className="font-bold text-orange-500">
                  {formatAmount(totals.gst)}
                </span>
              </span>
              <span className="text-text-muted">
                Total:{" "}
                <span className="font-bold text-primary">
                  {formatAmount(totals.grandTotal)}
                </span>
              </span>
            </div>
          </div>

          <div className="border-t border-border my-5" />

          {/* ── Terms & Conditions (matches Proposal Form) ── */}
          <div className="mb-5">
            <div className="flex justify-between items-center mb-3">
              <SectionHeader>Terms & Conditions</SectionHeader>
            </div>

            {/* Next line: single line with five buttons */}
            <div className="flex flex-wrap items-center gap-2 mb-4 bg-bg-primary/20 p-2.5 rounded-xl border border-bordergray/60">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedModalCategory(cat.id);
                      setAddConditionsOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-bordergray text-[11px] font-semibold bg-white text-text-muted hover:border-slate-300 hover:text-textcolor transition-all shadow-sm cursor-pointer"
                  >
                    <Icon size={12} className="text-text-subtle" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-[11px] font-bold text-emerald-700 tracking-widest">
                    Included
                  </h3>
                  {termOptions.inclusions.length > 0 && (
                    <label className="flex items-center gap-1.5 cursor-pointer group">
                      <SQCheckbox
                        size="small"
                        accent="green"
                        checked={
                          termOptions.inclusions.length > 0 &&
                          termOptions.inclusions.every((item) =>
                            formData.inclusions.includes(item),
                          )
                        }
                        onChange={() => {
                          const allSelected = termOptions.inclusions.every(
                            (item) => formData.inclusions.includes(item),
                          );
                          if (allSelected) {
                            setFormData((p) => ({ ...p, inclusions: [] }));
                          } else {
                            setFormData((p) => ({
                              ...p,
                              inclusions: [
                                ...new Set([
                                  ...p.inclusions,
                                  ...termOptions.inclusions,
                                ]),
                              ],
                            }));
                          }
                        }}
                      />
                      <span className="text-[10px] text-text-muted group-hover:text-textcolor font-semibold transition-colors">
                        Select All
                      </span>
                    </label>
                  )}
                </div>
                <div className="max-h-[160px] overflow-y-auto scroll-hidden-bar space-y-2">
                  {termOptions.inclusions.map((item, idx) => (
                    <label
                      key={idx}
                      className="flex items-start gap-2 cursor-pointer group font-semibold text-[10px]"
                    >
                      <SQCheckbox
                        accent="green"
                        checked={formData.inclusions.includes(item)}
                        onChange={() => toggleInclusion(item)}
                      />
                      <span className="text-[11px] text-text-muted group-hover:text-textcolor transition-colors leading-tight">
                        {item}
                      </span>
                    </label>
                  ))}
                  {termOptions.inclusions.length === 0 && (
                    <p className="text-[10px] text-text-subtle italic">
                      No inclusions defined.
                    </p>
                  )}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-[11px] font-bold text-red-500 tracking-widest">
                    Not Included
                  </h3>
                  {termOptions.exclusions.length > 0 && (
                    <label className="flex items-center gap-1.5 cursor-pointer group">
                      <SQCheckbox
                        size="small"
                        accent="red"
                        checked={
                          termOptions.exclusions.length > 0 &&
                          termOptions.exclusions.every((item) =>
                            formData.exclusions.includes(item),
                          )
                        }
                        onChange={() => {
                          const allSelected = termOptions.exclusions.every(
                            (item) => formData.exclusions.includes(item),
                          );
                          if (allSelected) {
                            setFormData((p) => ({ ...p, exclusions: [] }));
                          } else {
                            setFormData((p) => ({
                              ...p,
                              exclusions: [
                                ...new Set([
                                  ...p.exclusions,
                                  ...termOptions.exclusions,
                                ]),
                              ],
                            }));
                          }
                        }}
                      />
                      <span className="text-[10px] text-text-muted group-hover:text-textcolor font-semibold transition-colors">
                        Select All
                      </span>
                    </label>
                  )}
                </div>
                <div className="max-h-[160px] overflow-y-auto scroll-hidden-bar space-y-2">
                  {termOptions.exclusions.map((item, idx) => (
                    <label
                      key={idx}
                      className="flex items-start gap-2 cursor-pointer group font-semibold text-[11px]"
                    >
                      <SQCheckbox
                        accent="red"
                        checked={formData.exclusions.includes(item)}
                        onChange={() => toggleExclusion(item)}
                      />
                      <span className="text-[11px] text-text-muted group-hover:text-textcolor transition-colors leading-tight">
                        {item}
                      </span>
                    </label>
                  ))}
                  {termOptions.exclusions.length === 0 && (
                    <p className="text-[10px] text-text-subtle italic">
                      No exclusions defined.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-border my-5" />

          <div>
            <SectionHeader>Notes / Terms</SectionHeader>
            <InputField
              name="sq_notes"
              label=""
              type="textarea"
              rows={3}
              value={formData.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              placeholder="Optional notes for the client (payment terms, timelines, etc.)"
            />
          </div>
        </div>

        {/* ── Preview pane ── */}
        <div className="lg:sticky lg:top-0 lg:self-start">
          <p className="text-[10px] uppercase tracking-widest text-text-subtle font-bold mb-2 modal-no-print">
            Live Preview
          </p>
          <div className="quote-print-area rounded-xl border border-border bg-white p-6 shadow-sm">
            <QuotePreview quote={previewQuote} />
          </div>
        </div>
      </div>

      {/* Library Picker — same as Proposal Form */}
      {libraryPickerOpen && (
        <LibraryPickerModal
          onClose={() => setLibraryPickerOpen(false)}
          onPick={handleLibraryPick}
        />
      )}

      {/* Category Terms modal */}
      {addConditionsOpen && (
        <SQCategoryTermsModal
          category={selectedModalCategory}
          currentInclusions={formData.inclusions}
          currentExclusions={formData.exclusions}
          onApply={(selectedInc, selectedExc) => {
            const globalTerms = getGlobalTerms(selectedModalCategory);
            const globalInclusionTexts = globalTerms.inclusions.map(
              (t) => t.text,
            );
            const globalExclusionTexts = globalTerms.exclusions.map(
              (t) => t.text,
            );

            setTermOptions((prev) => ({
              inclusions: Array.from(
                new Set([...prev.inclusions, ...selectedInc]),
              ),
              exclusions: Array.from(
                new Set([...prev.exclusions, ...selectedExc]),
              ),
            }));

            setFormData((prev) => {
              const cleanInclusions = prev.inclusions.filter(
                (text) => !globalInclusionTexts.includes(text),
              );
              const cleanExclusions = prev.exclusions.filter(
                (text) => !globalExclusionTexts.includes(text),
              );

              return {
                ...prev,
                inclusions: Array.from(
                  new Set([...cleanInclusions, ...selectedInc]),
                ),
                exclusions: Array.from(
                  new Set([...cleanExclusions, ...selectedExc]),
                ),
              };
            });
            setAddConditionsOpen(false);
          }}
          onClose={() => setAddConditionsOpen(false)}
        />
      )}
    </Modal>
  );
};

export default SampleQuoteModal;
