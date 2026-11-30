import { Minus, Plus, RotateCcw, Redo2, Undo2, Volume1, Volume2 } from "lucide-react";
import { useRef, useState } from "react";

import { Badge } from "@/components/arc/badge/badge";
import { BillingPrice, BillingToggle } from "@/components/arc/billing-toggle/billing-toggle";
import type { BillingToggleOption } from "@/components/arc/billing-toggle/billing-toggle";
import { Button } from "@/components/arc/button/button";
import { ColorPicker } from "@/components/arc/color-picker/color-picker";
import type { ColorSwatch } from "@/components/arc/color-picker/color-picker";
import { ElasticSlider } from "@/components/arc/elastic-slider/elastic-slider";
import { InlineEdit } from "@/components/arc/inline-edit/inline-edit";
import { MentionInput, serializeMentions } from "@/components/arc/mention-input/mention-input";
import type { MentionChannel, MentionPerson, MentionValue } from "@/components/arc/mention-input/mention-input";
import { MoneyInput } from "@/components/arc/money-input/money-input";
import type { MoneyInputDetails } from "@/components/arc/money-input/money-input";
import { PhoneInput } from "@/components/arc/phone-input/phone-input";
import type { PhoneInputDetails } from "@/components/arc/phone-input/phone-input";
import { RangeHistogramSlider } from "@/components/arc/range-histogram-slider/range-histogram-slider";
import { Rating } from "@/components/arc/rating/rating";
import { RichTextEditor } from "@/components/arc/rich-text-editor/rich-text-editor";
import type { RichTextEditorHandle, RichTextValue } from "@/components/arc/rich-text-editor/rich-text-editor";
import { RulerSlider } from "@/components/arc/ruler-slider/ruler-slider";
import { ScrubInput } from "@/components/arc/scrub-input/scrub-input";
import { ShortcutKeys, ShortcutList, ShortcutRecorder } from "@/components/arc/shortcut-recorder/shortcut-recorder";
import type { ShortcutBinding, ShortcutListGroup } from "@/components/arc/shortcut-recorder/shortcut-recorder";
import { SignaturePad } from "@/components/arc/signature-pad/signature-pad";
import type { InkStroke } from "@/components/arc/signature-pad/signature-pad";
import { Slider } from "@/components/arc/slider/slider";

import { getItemsByCategory } from "../catalog";
import { DemoStage } from "../DemoStage";
import { media } from "../media";
import { tw } from "../tw";

const ADVANCED_INPUT_ITEMS = getItemsByCategory("advanced-inputs");

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

// Realistic nightly stay prices for the histogram range filter
const LISTING_PRICES: number[] = [
  68, 75, 82, 85, 92, 95, 98, 105, 110, 112, 115, 118, 120, 122, 125, 128, 130, 132, 135, 138, 140, 142, 145, 148, 150,
  152, 155, 158, 160, 162, 165, 168, 170, 174, 178, 180, 182, 185, 188, 190, 195, 198, 205, 210, 215, 220, 225, 232,
  240, 248, 255, 265, 275, 285, 295, 310, 325, 340, 360, 385, 410, 445, 480,
];

const INITIAL_SWATCHES: ColorSwatch[] = [
  { id: "s1", color: "#2F6BFF" },
  { id: "s2", color: "#7C3AED" },
  { id: "s3", color: "#10B981" },
  { id: "s4", color: "#F59E0B" },
  { id: "s5", color: "#EC4899" },
];

const EXISTING_BINDINGS: ShortcutBinding[] = [
  { shortcut: "mod+k", label: "Jump to component" },
  { shortcut: "mod+s", label: "Save workspace" },
  { shortcut: "mod+shift+p", label: "Open command bar" },
];

const SHORTCUT_GROUPS: ShortcutListGroup[] = [
  {
    label: "Navigation",
    items: [
      { label: "Jump to component", shortcut: "mod+k", keywords: "search palette find" },
      { label: "Toggle sidebar", shortcut: "mod+b", keywords: "panel drawer" },
      { label: "Next section", shortcut: "alt+down", keywords: "scroll" },
    ],
  },
  {
    label: "Editing",
    items: [
      { label: "Save draft", shortcut: "mod+s", keywords: "persist" },
      { label: "Undo last change", shortcut: "mod+z", keywords: "revert" },
      { label: "Duplicate item", shortcut: "mod+d", keywords: "clone" },
    ],
  },
];

const MENTION_PEOPLE: MentionPerson[] = [
  { id: "olivia", name: "Olivia Bennett", role: "Design Systems Lead", avatar: media("people/olivia-bennett.svg") },
  { id: "marcus", name: "Marcus Johnson", role: "Staff Frontend Engineer", avatar: media("people/marcus-johnson.svg") },
  { id: "chloe", name: "Chloe Nguyen", role: "Brand Designer", avatar: media("people/chloe-nguyen.svg") },
  { id: "daniel", name: "Daniel Kim", role: "Platform Engineer", avatar: media("people/daniel-kim.svg") },
  { id: "sofia", name: "Sofia Ramirez", role: "Accessibility Specialist", avatar: media("people/sofia-ramirez.svg") },
];

const MENTION_CHANNELS: MentionChannel[] = [
  { id: "design-system", name: "design-system", description: "Tokens, primitives, and reviews", members: 18 },
  { id: "releases", name: "releases", description: "Ship announcements and QA sign-off", members: 42 },
  { id: "motion-lab", name: "motion-lab", description: "Spring physics and View Transitions", members: 11 },
];

const DEFAULT_EDITOR_MARKDOWN = `## Arc UI Lab Notes

Type \`/\` on a new line for blocks, select text for the floating toolbar, or write **Markdown** shortcuts directly.

- Every control uses semantic CSS tokens and reduced-motion fallbacks
- Supports headings, lists, quotes, code blocks, and undo/redo history`;

const BILLING_OPTIONS: BillingToggleOption[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", badge: "Save 25%", activeBadge: "Saving 25%" },
];

export function AdvancedInputsDemos() {
  // 1. Rating
  const [overallRating, setOverallRating] = useState(4);
  const [halfRating, setHalfRating] = useState(4.5);

  // 2. Slider
  const [opacity, setOpacity] = useState(72);
  const [priceWindow, setPriceWindow] = useState<[number, number]>([25, 80]);

  // 3. ElasticSlider
  const [volume, setVolume] = useState(64);

  // 4. RangeHistogramSlider
  const [stayRange, setStayRange] = useState<[number, number]>([110, 260]);
  const matchingListings = LISTING_PRICES.filter((p) => p >= stayRange[0] && p <= stayRange[1]).length;

  // 5. RulerSlider
  const [focalLength, setFocalLength] = useState(50);

  // 6. ScrubInput
  const [boxWidth, setBoxWidth] = useState(140);
  const [boxWidthUnit, setBoxWidthUnit] = useState("px");
  const [boxRadius, setBoxRadius] = useState(16);
  const [boxRotation, setBoxRotation] = useState(0);

  // 7. InlineEdit
  const [projectTitle, setProjectTitle] = useState("Arc UI Playground");
  const [projectDesc, setProjectDesc] = useState(
    "Click this description to edit inline. Press Enter to save or Shift+Enter for a new line.",
  );
  const [inlineSaveCount, setInlineSaveCount] = useState(0);

  // 8. ColorPicker
  const [brandColor, setBrandColor] = useState("#2F6BFF");
  const [swatches, setSwatches] = useState<ColorSwatch[]>(INITIAL_SWATCHES);

  // 9. PhoneInput
  const [phoneValue, setPhoneValue] = useState("+14155550132");
  const [phoneCountry, setPhoneCountry] = useState("US");
  const [phoneDetails, setPhoneDetails] = useState<PhoneInputDetails | null>(null);

  // 10. MoneyInput
  const [invoiceCents, setInvoiceCents] = useState<number | null>(12500);
  const [currency, setCurrency] = useState("USD");
  const [moneyDetails, setMoneyDetails] = useState<MoneyInputDetails | null>(null);

  // 11. ShortcutRecorder
  const [customShortcut, setCustomShortcut] = useState<string | null>("mod+shift+d");
  const [shortcutNotice, setShortcutNotice] = useState("Click the recorder and press any modifier + key");

  // 12. MentionInput
  const [mentionValue, setMentionValue] = useState<MentionValue>({
    text: "Shipping @Olivia Bennett’s updated tokens to #design-system today.",
    mentions: [
      { kind: "person", id: "olivia", label: "Olivia Bennett", start: 9, end: 24 },
      { kind: "channel", id: "design-system", label: "design-system", start: 45, end: 59 },
    ],
  });
  const [submittedMention, setSubmittedMention] = useState<string | null>(null);

  // 13. RichTextEditor
  const editorRef = useRef<RichTextEditorHandle>(null);
  const [editorOutput, setEditorOutput] = useState<RichTextValue>({
    html: "",
    markdown: DEFAULT_EDITOR_MARKDOWN,
    text: "",
    empty: false,
  });
  const [editorHistory, setEditorHistory] = useState({ canUndo: false, canRedo: false });
  const [showMarkdownPreview, setShowMarkdownPreview] = useState(false);

  // 14. SignaturePad
  const [strokes, setStrokes] = useState<InkStroke[]>([]);

  // 15. BillingToggle
  const [billingPeriod, setBillingPeriod] = useState("yearly");
  const isYearly = billingPeriod === "yearly";

  return (
    <div className={tw("flex flex-col gap-8")}>
      <header className={tw("flex flex-col gap-4")}>
        <div className={tw("flex flex-wrap items-center gap-2")}>
          <Badge tone="neutral" size="sm">
            {ADVANCED_INPUT_ITEMS.length} components
          </Badge>
          <Badge tone="success" size="sm" dot>
            High-craft interactive controls
          </Badge>
        </div>
        <h1 className={tw("font-display text-3xl font-medium tracking-tight text-foreground")}>
          Sliders, Advanced Fields &amp; Editors
        </h1>
        <p className={tw("max-w-2xl text-sm leading-relaxed text-muted-foreground")}>
          Tactile sliders, Figma-style scrubbers, inline editors, color/phone/money fields, keyboard shortcut recorders,
          tokenized mentions, rich text editing, and a velocity-sensitive ink pad.
        </p>
        <div className={tw("flex flex-wrap gap-1.5")}>
          {ADVANCED_INPUT_ITEMS.map((item) => (
            <a
              key={item.slug}
              href={`#${item.slug}`}
              className={tw(
                "rounded-md border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground",
              )}
            >
              {item.title}
            </a>
          ))}
        </div>
      </header>

      <div className={tw("flex flex-col gap-6")}>
        {/* 1. rating */}
        <DemoStage
          id="rating"
          title="Rating"
          description="Interactive star rating with hover preview, half-star precision, rolling label feedback, and keyboard arrows."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              whole: {overallRating}/5 · half: {halfRating}/5
            </span>
          }
        >
          <div className={tw("flex flex-wrap items-start gap-8")}>
            <Rating
              label="Component polish"
              description="Click the selected star again to clear."
              value={overallRating}
              onChange={setOverallRating}
              size="lg"
            />
            <Rating
              label="Half-star precision"
              description="Supports 0.5 increments with pointer or arrow keys."
              value={halfRating}
              onChange={setHalfRating}
              allowHalf
              size="md"
            />
          </div>
        </DemoStage>

        {/* 2. slider */}
        <DemoStage
          id="slider"
          title="Slider"
          description="Single and dual-thumb range sliders with clickable marks, end slots, and live value bubbles."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              opacity: {opacity}% · range: {priceWindow[0]}–{priceWindow[1]}
            </span>
          }
        >
          <div className={tw("grid max-w-2xl gap-8 sm:grid-cols-2")}>
            <Slider
              label="Surface opacity"
              value={opacity}
              onValueChange={setOpacity}
              min={0}
              max={100}
              step={1}
              marks={[
                { value: 0, label: "0%" },
                { value: 50, label: "50%" },
                { value: 100, label: "100%" },
              ]}
              format={(v) => `${v}%`}
              start={<Minus className={tw("size-3.5 text-muted-foreground")} />}
              end={<Plus className={tw("size-3.5 text-muted-foreground")} />}
            />
            <Slider
              label="Score threshold"
              value={priceWindow}
              onValueChange={setPriceWindow}
              min={0}
              max={100}
              step={5}
              minStepsBetweenThumbs={2}
              thumbLabels={["Minimum score", "Maximum score"]}
            />
          </div>
        </DemoStage>

        {/* 3. elastic-slider */}
        <DemoStage
          id="elastic-slider"
          title="Elastic slider"
          description="Rubber-band overdrag slider with magnetic detents and swaying value bubble when pulled past its limits."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>volume: {volume}%</span>}
        >
          <div className={tw("max-w-md")}>
            <ElasticSlider
              label="Master volume"
              value={volume}
              onValueChange={setVolume}
              min={0}
              max={100}
              step={1}
              marks={[
                { value: 0, label: "Mute" },
                { value: 50, label: "Balanced" },
                { value: 100, label: "Max" },
              ]}
              format={(v) => `${v}%`}
              startIcon={<Volume1 className={tw("size-4")} />}
              endIcon={<Volume2 className={tw("size-4")} />}
            />
          </div>
        </DemoStage>

        {/* 4. range-histogram-slider */}
        <DemoStage
          id="range-histogram-slider"
          title="Range histogram slider"
          description="Dual-thumb range filter rendered directly over a live distribution histogram with bin snapping."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              {matchingListings} of {LISTING_PRICES.length} stays (${stayRange[0]}–${stayRange[1]})
            </span>
          }
        >
          <div className={tw("max-w-lg")}>
            <RangeHistogramSlider
              label="Nightly rate"
              data={LISTING_PRICES}
              value={stayRange}
              onValueChange={setStayRange}
              min={50}
              max={500}
              step={5}
              bins={28}
              format={(v) => `$${v}`}
              thumbLabels={["Minimum nightly rate", "Maximum nightly rate"]}
            />
          </div>
        </DemoStage>

        {/* 5. ruler-slider */}
        <DemoStage
          id="ruler-slider"
          title="Ruler slider"
          description="Momentum tick tape sliding beneath a fixed center needle. Drag, flick, tap ticks, or use arrow keys."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{focalLength} mm</span>}
        >
          <div className={tw("max-w-lg")}>
            <RulerSlider
              label="Lens focal length"
              value={focalLength}
              onValueChange={setFocalLength}
              min={16}
              max={200}
              step={2}
              majorEvery={5}
              spacing={10}
              unit="mm"
            />
          </div>
        </DemoStage>

        {/* 6. scrub-input */}
        <DemoStage
          id="scrub-input"
          title="Scrub input"
          description="Figma-style numeric fields: drag the label sideways to scrub, double-click to reset, or type math like 120*1.5."
          controls={
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setBoxWidth(140);
                setBoxRadius(16);
                setBoxRotation(0);
              }}
            >
              <RotateCcw className={tw("size-3.5")} aria-hidden="true" />
              <span>Reset box</span>
            </Button>
          }
        >
          <div className={tw("flex flex-col gap-6 sm:flex-row sm:items-center")}>
            <div className={tw("grid w-full max-w-xs gap-3")}>
              <ScrubInput
                label="W"
                aria-label="Box width"
                value={boxWidth}
                onValueChange={(val) => setBoxWidth(val)}
                min={64}
                max={240}
                step={1}
                unit={boxWidthUnit}
                units={["px", "%"]}
                onUnitChange={setBoxWidthUnit}
                resetValue={140}
              />
              <ScrubInput
                label="R"
                aria-label="Corner radius"
                value={boxRadius}
                onValueChange={(val) => setBoxRadius(val)}
                min={0}
                max={64}
                step={1}
                unit="px"
                resetValue={16}
              />
              <ScrubInput
                label="°"
                aria-label="Rotation angle"
                value={boxRotation}
                onValueChange={(val) => setBoxRotation(val)}
                min={-180}
                max={180}
                step={1}
                wrap
                unit="°"
                resetValue={0}
              />
            </div>

            <div
              className={tw(
                "flex min-h-40 flex-1 items-center justify-center rounded-lg border border-dashed border-border bg-card/50 p-6",
              )}
            >
              <div
                className={tw(
                  "flex h-24 items-center justify-center border border-foreground/20 bg-foreground/10 font-mono text-xs text-foreground transition-colors",
                )}
                style={{
                  width: boxWidthUnit === "%" ? `${Math.min(100, Math.max(25, boxWidth))}%` : `${boxWidth}px`,
                  borderRadius: `${boxRadius}px`,
                  transform: `rotate(${boxRotation}deg)`,
                }}
              >
                {boxWidth}
                {boxWidthUnit} · {boxRotation}°
              </div>
            </div>
          </div>
        </DemoStage>

        {/* 7. inline-edit */}
        <DemoStage
          id="inline-edit"
          title="Inline edit"
          description="Click text to edit directly in place without layout jump, with validation and async save state."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>saves: {inlineSaveCount}</span>}
        >
          <div className={tw("flex max-w-xl flex-col gap-3 rounded-lg border border-border bg-card p-5")}>
            <InlineEdit
              label="Project title"
              as="h3"
              variant="title"
              value={projectTitle}
              validate={(next) => (next.trim().length < 3 ? "Title needs at least 3 characters." : null)}
              onSave={async (next) => {
                await delay(450);
                setProjectTitle(next);
                setInlineSaveCount((c) => c + 1);
              }}
            />
            <InlineEdit
              label="Project description"
              as="p"
              variant="body"
              multiline
              value={projectDesc}
              placeholder="Add a short description..."
              onSave={async (next) => {
                await delay(450);
                setProjectDesc(next);
                setInlineSaveCount((c) => c + 1);
              }}
            />
          </div>
        </DemoStage>

        {/* 8. color-picker */}
        <DemoStage
          id="color-picker"
          title="Color picker"
          description="Morphing swatch picker with HEX, RGB, HSL, and OKLCH formats, WCAG contrast readout, and saved swatches."
          controls={
            <span className={tw("flex items-center gap-2 font-mono text-xs text-muted-foreground")}>
              <span
                className={tw("size-3 rounded-full border border-border")}
                style={{ backgroundColor: brandColor }}
              />
              {brandColor}
            </span>
          }
        >
          <div className={tw("flex flex-wrap items-center gap-6")}>
            <ColorPicker
              label="Brand accent"
              value={brandColor}
              onValueChange={setBrandColor}
              swatches={swatches}
              onSwatchesChange={setSwatches}
              defaultFormat="hex"
            />
            <div
              className={tw(
                "flex h-16 min-w-48 items-center justify-center rounded-lg border border-border px-4 text-sm font-medium text-white shadow-xs",
              )}
              style={{ backgroundColor: brandColor }}
            >
              Live surface preview
            </div>
          </div>
        </DemoStage>

        {/* 9. phone-input */}
        <DemoStage
          id="phone-input"
          title="Phone input"
          description="International country picker with live national formatting, paste parsing, and E.164 validation."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              E.164: {phoneValue || "empty"} ({phoneDetails?.status ?? "valid"})
            </span>
          }
        >
          <div className={tw("max-w-sm")}>
            <PhoneInput
              label="Support phone"
              description="Try switching country or pasting +44 7400 123456."
              value={phoneValue}
              country={phoneCountry}
              preferredCountries={["US", "GB", "AE", "DE"]}
              onCountryChange={setPhoneCountry}
              onValueChange={(next, details) => {
                setPhoneValue(next);
                setPhoneDetails(details);
              }}
            />
          </div>
        </DemoStage>

        {/* 10. money-input */}
        <DemoStage
          id="money-input"
          title="Money input"
          description="Minor-unit currency input with live grouping, rolling digits, quick-add chips, and multi-currency switcher."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              minor: {invoiceCents ?? "null"} ({moneyDetails?.formatted ?? `${currency}`})
            </span>
          }
        >
          <div className={tw("max-w-sm")}>
            <MoneyInput
              label="Invoice deposit"
              description="Stores exact minor units (cents/yen) with min/max bounds."
              value={invoiceCents}
              currency={currency}
              onCurrencyChange={setCurrency}
              onValueChange={(next, details) => {
                setInvoiceCents(next);
                setMoneyDetails(details);
              }}
              min={500}
              max={100_000_00}
              quickAdd={[25, 100, 500]}
            />
          </div>
        </DemoStage>

        {/* 11. shortcut-recorder */}
        <DemoStage
          id="shortcut-recorder"
          title="Shortcut recorder"
          description="Capture keyboard combos into live keycaps with conflict detection against existing bindings, paired with ShortcutList."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{shortcutNotice}</span>}
        >
          <div className={tw("grid gap-6 lg:grid-cols-2")}>
            <div className={tw("flex flex-col gap-4")}>
              <ShortcutRecorder
                label="Quick duplicate shortcut"
                description="Try recording ⌘K to trigger the built-in conflict prompt."
                value={customShortcut}
                resetValue="mod+shift+d"
                bindings={EXISTING_BINDINGS}
                onValueChange={(next, { replaced }) => {
                  setCustomShortcut(next);
                  setShortcutNotice(
                    replaced
                      ? `Reassigned from "${replaced.label}" -> ${next ?? "cleared"}`
                      : `Bound to ${next ?? "none"}`,
                  );
                }}
              />
              <div className={tw("flex items-center gap-2 text-xs text-muted-foreground")}>
                <span>Current cap preview:</span>
                {customShortcut ? <ShortcutKeys shortcut={customShortcut} size="sm" /> : <span>Unbound</span>}
              </div>
            </div>
            <ShortcutList groups={SHORTCUT_GROUPS} searchable searchPlaceholder="Filter bindings..." />
          </div>
        </DemoStage>

        {/* 12. mention-input */}
        <DemoStage
          id="mention-input"
          title="Mention input"
          description="Textarea with tokenized @people and #channel autocomplete suggestions and structured serialization."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              {mentionValue.mentions.length} mentions
            </span>
          }
        >
          <div className={tw("flex max-w-xl flex-col gap-3")}>
            <MentionInput
              aria-label="Team update"
              value={mentionValue}
              onChange={setMentionValue}
              people={MENTION_PEOPLE}
              channels={MENTION_CHANNELS}
              minRows={3}
              submitOnEnter
              onSubmit={(val) => setSubmittedMention(serializeMentions(val))}
              placeholder="Type @ for teammates or # for channels... (Enter to serialize)"
            />
            <div
              className={tw(
                "rounded-lg border border-border bg-card px-3.5 py-2.5 font-mono text-xs text-muted-foreground",
              )}
            >
              <div>serialized: {serializeMentions(mentionValue)}</div>
              {submittedMention ? (
                <div className={tw("mt-1 text-foreground")}>submitted: {submittedMention}</div>
              ) : null}
            </div>
          </div>
        </DemoStage>

        {/* 13. rich-text-editor */}
        <DemoStage
          id="rich-text-editor"
          title="Rich text editor"
          description="Lightweight editor with Markdown shortcuts, slash commands (/), selection toolbar, and imperative undo/redo handle."
          controls={
            <div className={tw("flex items-center gap-1.5")}>
              <Button
                size="sm"
                variant="ghost"
                disabled={!editorHistory.canUndo}
                onClick={() => editorRef.current?.undo()}
                aria-label="Undo"
              >
                <Undo2 className={tw("size-3.5")} />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={!editorHistory.canRedo}
                onClick={() => editorRef.current?.redo()}
                aria-label="Redo"
              >
                <Redo2 className={tw("size-3.5")} />
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setShowMarkdownPreview((v) => !v)}>
                {showMarkdownPreview ? "Hide Markdown" : "View Markdown"}
              </Button>
            </div>
          }
        >
          <div className={tw("flex flex-col gap-4")}>
            <RichTextEditor
              ref={editorRef}
              defaultMarkdown={DEFAULT_EDITOR_MARKDOWN}
              onChange={setEditorOutput}
              onHistoryChange={setEditorHistory}
              aria-label="Release notes editor"
            />
            {showMarkdownPreview ? (
              <pre
                className={tw(
                  "overflow-x-auto rounded-lg border border-border bg-card p-4 font-mono text-xs text-muted-foreground",
                )}
              >
                {editorOutput.markdown}
              </pre>
            ) : null}
          </div>
        </DemoStage>

        {/* 14. signature-pad */}
        <DemoStage
          id="signature-pad"
          title="Signature pad"
          description="Velocity-sensitive ink pad with pen colors, stroke weights, undo/redo, live replay, and SVG/PNG export."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              {strokes.length} {strokes.length === 1 ? "stroke" : "strokes"}
            </span>
          }
        >
          <div className={tw("max-w-2xl")}>
            <SignaturePad
              signer="Olivia Bennett"
              hint="Draw your signature above the line"
              defaultColor="black"
              defaultWidth="medium"
              fileName="arc-signature"
              onChange={setStrokes}
            />
          </div>
        </DemoStage>

        {/* 15. billing-toggle */}
        <DemoStage
          id="billing-toggle"
          title="Billing toggle"
          description="Monthly/yearly switch with morphing savings badge paired with rolling BillingPrice readouts."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>period: {billingPeriod}</span>}
        >
          <div className={tw("flex flex-col gap-6")}>
            <div className={tw("flex justify-start")}>
              <BillingToggle
                value={billingPeriod}
                onValueChange={setBillingPeriod}
                options={BILLING_OPTIONS}
                size="lg"
              />
            </div>

            <div className={tw("grid gap-4 sm:grid-cols-2")}>
              <div className={tw("flex flex-col gap-2 rounded-xl border border-border bg-card p-5")}>
                <span className={tw("text-sm font-medium text-foreground")}>Creator</span>
                <BillingPrice
                  amount={isYearly ? 18 : 24}
                  was={isYearly ? 24 : undefined}
                  period={isYearly ? "per month, billed yearly" : "per month"}
                />
                <p className={tw("text-xs text-muted-foreground")}>Unlimited personal workspaces and live previews.</p>
              </div>
              <div className={tw("flex flex-col gap-2 rounded-xl border border-border bg-card p-5")}>
                <span className={tw("text-sm font-medium text-foreground")}>Studio Team</span>
                <BillingPrice
                  amount={isYearly ? 59 : 79}
                  was={isYearly ? 79 : undefined}
                  period={isYearly ? "per month, billed yearly" : "per month"}
                />
                <p className={tw("text-xs text-muted-foreground")}>
                  Shared registries, custom tokens, and priority QA.
                </p>
              </div>
            </div>
          </div>
        </DemoStage>
      </div>
    </div>
  );
}
