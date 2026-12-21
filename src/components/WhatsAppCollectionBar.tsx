import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Plus,
  Users,
  X,
} from 'lucide-react';
import {
  downloadContactsVcf,
  parseBulkWhatsAppNumbers,
} from '../utils/schoolPortalStore';
import { formatPhoneDisplay } from '../utils/whatsapp';

export interface CollectionContactItem {
  name: string;
  phone: string;
}

interface WhatsAppCollectionBarProps {
  title: string;
  vcfFilename: string;
  contacts: CollectionContactItem[];
  /** Called when the user pastes bulk numbers and clicks Add to Collection */
  onBulkAdd?: (rawText: string) => void;
  /** Called when user removes a single number chip (only shown if editable) */
  onRemovePhone?: (phone: string) => void;
  /** Optional quick button (e.g., "Collect From All Classes") */
  onAutoCollect?: () => void;
  autoCollectLabel?: string;
}

export function WhatsAppCollectionBar({
  title,
  vcfFilename,
  contacts,
  onBulkAdd,
  onRemovePhone,
  onAutoCollect,
  autoCollectLabel,
}: WhatsAppCollectionBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState('');

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 2500);
  };

  // Deduplicate by digits for clean export
  const uniqueContacts: CollectionContactItem[] = [];
  const seen = new Set<string>();
  for (const c of contacts) {
    const key = c.phone.replace(/\D/g, '');
    if (key.length >= 10 && !seen.has(key)) {
      seen.add(key);
      uniqueContacts.push(c);
    }
  }

  const handleCopyAll = async () => {
    if (uniqueContacts.length === 0) {
      showFeedback('No WhatsApp numbers in collection yet.');
      return;
    }
    try {
      const text = uniqueContacts.map((c) => formatPhoneDisplay(c.phone) || c.phone).join(', ');
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showFeedback(`Copied ${uniqueContacts.length} WhatsApp numbers.`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showFeedback('Could not copy automatically.');
    }
  };

  const handleDownloadVcf = () => {
    const ok = downloadContactsVcf(vcfFilename, uniqueContacts);
    if (ok) {
      showFeedback(
        `Saved ${uniqueContacts.length} contacts (.vcf). Open on phone to add to a WhatsApp Group/Broadcast!`,
      );
    } else {
      showFeedback('No valid numbers to export.');
    }
  };

  const handleAddBulk = () => {
    const parsed = parseBulkWhatsAppNumbers(bulkText);
    if (parsed.length === 0) {
      showFeedback('Enter valid WhatsApp numbers (03xx...) separated by comma or newline.');
      return;
    }
    onBulkAdd?.(bulkText);
    setBulkText('');
    showFeedback(`Added ${parsed.length} WhatsApp number(s) to collection.`);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#C0DFCE] bg-[#F5FBF7]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs font-bold text-[#09432A]">
          <Users className="h-4 w-4 shrink-0 text-[#0D5C3A]" />
          <span>{title}</span>
          <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#166534]">
            {uniqueContacts.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onAutoCollect && (
            <button
              type="button"
              onClick={onAutoCollect}
              className="btn-wave inline-flex items-center gap-1 rounded-md border border-[#86EFAC] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#166534] hover:bg-[#DCFCE7]"
            >
              <Plus className="h-3 w-3" />
              {autoCollectLabel || 'Collect All'}
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyAll}
            className="btn-wave inline-flex items-center gap-1 rounded-md border border-[#86EFAC] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#166534] hover:bg-[#DCFCE7]"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied!' : 'Copy Numbers'}
          </button>
          <button
            type="button"
            onClick={handleDownloadVcf}
            className="btn-wave inline-flex items-center gap-1 rounded-md border border-[#86EFAC] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#166534] hover:bg-[#DCFCE7]"
            title="Save all numbers as phone contacts file to create a WhatsApp Broadcast or Group in one tap"
          >
            <Download className="h-3 w-3" />
            Save .vcf
          </button>
          {onBulkAdd && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="btn-wave inline-flex items-center gap-1 rounded-md bg-[#0D5C3A] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#09432A]"
            >
              {expanded ? 'Hide' : 'Add Numbers'}
              {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="border-t border-[#C0DFCE] bg-[#ECFDF3] px-3.5 py-1.5 text-[11px] font-semibold text-[#166534]">
          {feedback}
        </div>
      )}

      {expanded && onBulkAdd && (
        <div className="space-y-2.5 border-t border-[#C0DFCE] bg-white p-3.5">
          <label className="block text-[11px] font-semibold text-[#111C16]">
            Paste multiple WhatsApp numbers (comma or new line separated) to build your collection:
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <textarea
              rows={2}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={`03001234567, 03492827867\n03129876543`}
              className="flex-1 rounded-lg border border-[#DCE4DF] bg-[#F8FAF9] px-2.5 py-1.5 font-mono text-xs focus:border-[#0D5C3A] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddBulk}
              className="btn-wave inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-[#16A34A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#15803D]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add to Collection
            </button>
          </div>

          {uniqueContacts.length > 0 && (
            <div className="portal-scroll flex max-h-24 flex-wrap gap-1.5 overflow-y-auto pt-1">
              {uniqueContacts.map((c) => (
                <span
                  key={c.phone}
                  className="inline-flex items-center gap-1 rounded-full border border-[#DCE4DF] bg-[#F8FAF9] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#111C16]"
                >
                  {formatPhoneDisplay(c.phone) || c.phone}
                  {onRemovePhone && (
                    <button
                      type="button"
                      onClick={() => onRemovePhone(c.phone)}
                      className="text-[#991B1B] hover:text-[#DC2626]"
                      title="Remove number from collection"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
