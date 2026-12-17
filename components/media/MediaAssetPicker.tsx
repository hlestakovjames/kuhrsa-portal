"use client";

type MediaAssetOption = {
  id: string;
  fileName: string;
  status: string;
  kind?: "IMAGE" | "VIDEO" | string;
  publicUrl: string | null;
  altText: string | null;
};

type Props = {
  assets: MediaAssetOption[];
  value: string;
  onChange: (url: string) => void;
  label: string;
  placeholder?: string;
  disabled?: boolean;
};

export default function MediaAssetPicker({
  assets,
  value,
  onChange,
  label,
  placeholder = "Select a published image",
  disabled = false,
}: Props) {
  const imageAssets = assets.filter((asset) => asset.status === "PUBLISHED" && (asset.kind === undefined || asset.kind === "IMAGE") && !!asset.publicUrl);
  const selected = imageAssets.find((asset) => asset.publicUrl === value);

  return (
    <div className="space-y-2">
      <label className="block">
        <span className="mb-1 block text-xs font-bold text-black/60">{label}</span>
        <select
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-xl border bg-white px-3 py-2.5 text-sm disabled:opacity-50"
        >
          <option value="">{placeholder}</option>
          {imageAssets.map((asset) => (
            <option key={asset.id} value={asset.publicUrl || ""}>{asset.fileName}</option>
          ))}
        </select>
      </label>
      {selected?.publicUrl && (
        <div className="flex items-center gap-3 rounded-xl border border-black/10 bg-white p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={selected.publicUrl} alt={selected.altText || selected.fileName} className="h-14 w-20 rounded-lg object-cover" />
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[#0B2633]">{selected.fileName}</p>
            <p className="text-[10px] text-black/40">Published media asset</p>
          </div>
          <button type="button" onClick={() => onChange("")} className="ml-auto rounded-lg border px-2 py-1 text-[10px] font-bold">Clear</button>
        </div>
      )}
    </div>
  );
}
