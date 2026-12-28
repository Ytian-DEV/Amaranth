import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import Youtube from '@tiptap/extension-youtube';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Columns2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  MessageSquareQuote,
  Minus,
  PanelLeft,
  Quote,
  Redo2,
  Rows2,
  Table as TableIcon,
  Trash2,
  Undo2,
  Youtube as YoutubeIcon,
} from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import type { Json } from '@/lib/database.types';
import { cn } from '@/lib/cn';
import { publicUrl } from '@/lib/media';
import { EditorialCallout, EditorialFigure, EditorialPullQuote, type FigureAttrs, type PullQuoteAttrs } from './editorialNodes';

export type RichTextValue = { json: Json; html: string; text: string };

function ToolButton({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        'grid size-9 place-items-center rounded-md text-ink transition-colors hover:bg-green-soft disabled:opacity-40',
        active && 'bg-green-soft text-green-700',
      )}
    >
      {children}
    </button>
  );
}

function FigureModal({
  initial,
  onCancel,
  onSave,
}: {
  initial: FigureAttrs;
  onCancel: () => void;
  onSave: (attrs: FigureAttrs) => void;
}) {
  const [alt, setAlt] = useState(initial.alt);
  const [caption, setCaption] = useState(initial.caption);
  const [credit, setCredit] = useState(initial.credit);
  return (
    <Modal
      open
      onClose={onCancel}
      title="Image details"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={() => onSave({ ...initial, alt: alt.trim(), caption: caption.trim(), credit: credit.trim() })}>
            Insert image
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <img src={initial.src} alt={alt} className="max-h-52 w-full rounded-md object-cover" />
        <Field label="Alt text" hint="Describes the image for screen readers">
          {({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} value={alt} onChange={(e) => setAlt(e.target.value)} />}
        </Field>
        <Field label="Caption" hint="Optional — shown below the image">
          {({ id, describedBy }) => <Textarea id={id} rows={2} aria-describedby={describedBy} value={caption} onChange={(e) => setCaption(e.target.value)} />}
        </Field>
        <Field label="Photo credit" hint="e.g. Photo by Juan Dela Cruz / Amaranth">
          {({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} value={credit} onChange={(e) => setCredit(e.target.value)} />}
        </Field>
      </div>
    </Modal>
  );
}

function PullQuoteModal({
  onCancel,
  onSave,
}: {
  onCancel: () => void;
  onSave: (attrs: PullQuoteAttrs) => void;
}) {
  const [quote, setQuote] = useState('');
  const [attribution, setAttribution] = useState('');
  return (
    <Modal
      open
      onClose={onCancel}
      title="Insert pull quote"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button disabled={!quote.trim()} onClick={() => onSave({ quote: quote.trim(), attribution: attribution.trim() })}>
            Insert quote
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Quote" required>
          {({ id }) => <Textarea id={id} rows={3} value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="Key quote from the story…" />}
        </Field>
        <Field label="Attribution" hint="Optional — speaker or source">
          {({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} value={attribution} onChange={(e) => setAttribution(e.target.value)} placeholder="e.g. Dr. Maria Santos" />}
        </Field>
      </div>
    </Modal>
  );
}

function Toolbar({
  editor,
  onImage,
  onPullQuote,
  uploading,
}: {
  editor: Editor;
  onImage?: () => void;
  onPullQuote: () => void;
  uploading: boolean;
}) {
  const icon = 'size-[18px]';
  // TipTap 3 doesn't re-render on every transaction; subscribe to just what the toolbar shows
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      h2: e.isActive('heading', { level: 2 }),
      h3: e.isActive('heading', { level: 3 }),
      bulletList: e.isActive('bulletList'),
      orderedList: e.isActive('orderedList'),
      blockquote: e.isActive('blockquote'),
      callout: e.isActive('editorialCallout'),
      table: e.isActive('table'),
      link: e.isActive('link'),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const setLink = () => {
    const previous = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link address (leave empty to remove)', previous ?? 'https://');
    if (url === null) return;
    if (!url.trim() || url === 'https://') editor.chain().focus().unsetLink().run();
    else editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };
  const addVideo = () => {
    const url = window.prompt('YouTube link');
    if (url) editor.chain().focus().setYoutubeVideo({ src: url }).run();
  };
  const toggleCallout = () => {
    if (state.callout) editor.chain().focus().lift('editorialCallout').run();
    else editor.chain().focus().wrapIn('editorialCallout').run();
  };
  return (
    <div role="toolbar" aria-label="Formatting" className="sticky top-14 z-10 flex flex-wrap items-center gap-0.5 border-b border-line bg-surface px-2 py-1.5 lg:top-0">
      <ToolButton label="Bold" active={state.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
        <Bold className={icon} aria-hidden />
      </ToolButton>
      <ToolButton label="Italic" active={state.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
        <Italic className={icon} aria-hidden />
      </ToolButton>
      <span className="mx-1 h-6 w-px bg-line" aria-hidden />
      <ToolButton label="Heading" active={state.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
        <Heading2 className={icon} aria-hidden />
      </ToolButton>
      <ToolButton label="Subheading" active={state.h3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
        <Heading3 className={icon} aria-hidden />
      </ToolButton>
      <ToolButton label="Bulleted list" active={state.bulletList} onClick={() => editor.chain().focus().toggleBulletList().run()}>
        <List className={icon} aria-hidden />
      </ToolButton>
      <ToolButton label="Numbered list" active={state.orderedList} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
        <ListOrdered className={icon} aria-hidden />
      </ToolButton>
      <ToolButton label="Quote" active={state.blockquote} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
        <Quote className={icon} aria-hidden />
      </ToolButton>
      <ToolButton label="Pull quote" onClick={onPullQuote}>
        <MessageSquareQuote className={icon} aria-hidden />
      </ToolButton>
      <ToolButton label="Factbox / Callout" active={state.callout} onClick={toggleCallout}>
        <PanelLeft className={icon} aria-hidden />
      </ToolButton>
      <ToolButton label="Divider" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
        <Minus className={icon} aria-hidden />
      </ToolButton>
      <span className="mx-1 h-6 w-px bg-line" aria-hidden />
      <ToolButton label="Link" active={state.link} onClick={setLink}>
        <Link2 className={icon} aria-hidden />
      </ToolButton>
      {onImage && (
        <ToolButton label={uploading ? 'Uploading image…' : 'Insert image'} disabled={uploading} onClick={onImage}>
          <ImagePlus className={icon} aria-hidden />
        </ToolButton>
      )}
      <ToolButton label="Insert table" active={state.table} onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
        <TableIcon className={icon} aria-hidden />
      </ToolButton>
      {state.table && (
        <>
          <ToolButton label="Add row below" onClick={() => editor.chain().focus().addRowAfter().run()}>
            <Rows2 className={icon} aria-hidden />
          </ToolButton>
          <ToolButton label="Add column right" onClick={() => editor.chain().focus().addColumnAfter().run()}>
            <Columns2 className={icon} aria-hidden />
          </ToolButton>
          <ToolButton label="Delete table" onClick={() => editor.chain().focus().deleteTable().run()}>
            <Trash2 className={icon} aria-hidden />
          </ToolButton>
        </>
      )}
      <ToolButton label="Embed YouTube video" onClick={addVideo}>
        <YoutubeIcon className={icon} aria-hidden />
      </ToolButton>
      <span className="ml-auto flex">
        <ToolButton label="Undo" disabled={!state.canUndo} onClick={() => editor.chain().focus().undo().run()}>
          <Undo2 className={icon} aria-hidden />
        </ToolButton>
        <ToolButton label="Redo" disabled={!state.canRedo} onClick={() => editor.chain().focus().redo().run()}>
          <Redo2 className={icon} aria-hidden />
        </ToolButton>
      </span>
    </div>
  );
}

/** Article body editor (TipTap). Emits JSON for re-editing, HTML for display and text for search. */
export function RichText({
  initial,
  onChange,
  editable = true,
  uploadImage,
}: {
  initial: Json | string | null;
  onChange: (value: RichTextValue) => void;
  editable?: boolean;
  /** Uploads a file and resolves to { bucket, path, alt } of the stored image. */
  uploadImage?: (file: File) => Promise<{ bucket: string; path: string; alt?: string }>;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingFigure, setPendingFigure] = useState<FigureAttrs | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);

  const editor = useEditor({
    editable,
    extensions: [
      // TipTap 3's StarterKit includes Link (and Underline); configure it here instead of adding it twice
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer' } },
      }),
      EditorialFigure,
      EditorialPullQuote,
      EditorialCallout,
      TableKit.configure({ table: { resizable: false } }),
      Image.configure({ HTMLAttributes: { loading: 'lazy' } }),
      Youtube.configure({ nocookie: true, width: 640, height: 360 }),
      Placeholder.configure({ placeholder: 'Write the story…' }),
      CharacterCount,
    ],
    content: (initial as object | string | null) ?? '',
    editorProps: {
      attributes: { class: 'prose-article min-h-[420px] px-5 py-6 focus:outline-none md:px-8', 'aria-label': 'Article body', role: 'textbox', 'aria-multiline': 'true' },
    },
    onUpdate: ({ editor: e }) => onChange({ json: e.getJSON() as Json, html: e.getHTML(), text: e.getText({ blockSeparator: '\n\n' }) }),
  });

  const words = useEditorState({ editor, selector: ({ editor: e }) => (e?.storage.characterCount.words() as number | undefined) ?? 0 });

  async function onPick(file: File | undefined) {
    if (!file || !editor || !uploadImage) return;
    setError(null);
    setUploading(true);
    try {
      const stored = await uploadImage(file);
      const src = publicUrl(stored.bucket, stored.path);
      if (!src) throw new Error('Uploaded image has no public address.');
      setPendingFigure({ src, alt: stored.alt ?? '', caption: '', credit: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  if (!editor) return <div className="min-h-[480px] rounded-[12px] border border-line bg-surface" aria-busy />;

  return (
    <div className="overflow-hidden rounded-[12px] border border-line bg-surface focus-within:border-green-700">
      {editable && (
        <Toolbar
          editor={editor}
          onImage={uploadImage ? () => fileInput.current?.click() : undefined}
          onPullQuote={() => setQuoteOpen(true)}
          uploading={uploading}
        />
      )}
      <EditorContent editor={editor} />
      <div className="flex items-center justify-between border-t border-line px-4 py-2 text-meta font-normal text-ink-muted">
        <span>
          {words} words · about {Math.max(1, Math.ceil(words / 220))} min read
        </span>
        {error && (
          <span role="alert" className="text-alert">
            {error}
          </span>
        )}
      </div>
      <input ref={fileInput} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void onPick(e.target.files?.[0])} />
      {pendingFigure && (
        <FigureModal
          initial={pendingFigure}
          onCancel={() => setPendingFigure(null)}
          onSave={(attrs) => {
            editor.chain().focus().insertContent({ type: 'editorialFigure', attrs }).run();
            setPendingFigure(null);
          }}
        />
      )}
      {quoteOpen && (
        <PullQuoteModal
          onCancel={() => setQuoteOpen(false)}
          onSave={(attrs) => {
            editor.chain().focus().insertContent({ type: 'editorialPullQuote', attrs }).run();
            setQuoteOpen(false);
          }}
        />
      )}
    </div>
  );
}
