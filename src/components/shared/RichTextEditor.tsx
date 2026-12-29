import { useEffect, useRef } from "react";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Pilcrow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toEditorHtml } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

type RichTextEditorProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  minHeightClassName?: string;
};

const TOOLBAR = [
  { command: "formatBlock", value: "h2", label: "Heading 2", icon: Heading2 },
  { command: "formatBlock", value: "h3", label: "Heading 3", icon: Heading3 },
  { command: "formatBlock", value: "p", label: "Paragraph", icon: Pilcrow },
  { command: "bold", label: "Bold", icon: Bold },
  { command: "italic", label: "Italic", icon: Italic },
  { command: "insertUnorderedList", label: "Bullet list", icon: List },
  { command: "insertOrderedList", label: "Numbered list", icon: ListOrdered },
] as const;

export function RichTextEditor({
  id,
  value,
  onChange,
  placeholder,
  disabled = false,
  minHeightClassName = "min-h-40",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const next = toEditorHtml(value);
    if (editor.innerHTML !== next) {
      editor.innerHTML = next;
    }
  }, [value]);

  const emitChange = () => {
    const editor = editorRef.current;
    if (!editor) return;
    onChange(editor.innerHTML);
  };

  const runCommand = (command: string, commandValue?: string) => {
    if (disabled) return;
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-input bg-transparent",
        disabled && "opacity-60",
      )}
    >
      <div className="flex flex-wrap gap-1 border-b bg-muted/30 p-1.5">
        {TOOLBAR.map((item) => {
          const Icon = item.icon;
          return (
            <Button
              key={item.label}
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={disabled}
              aria-label={item.label}
              title={item.label}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() =>
                runCommand(
                  item.command,
                  "value" in item ? item.value : undefined,
                )
              }
            >
              <Icon />
            </Button>
          );
        })}
      </div>
      <div
        id={id}
        ref={editorRef}
        role="textbox"
        aria-multiline="true"
        aria-label={placeholder ?? "Rich text editor"}
        contentEditable={!disabled}
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={emitChange}
        onBlur={emitChange}
        className={cn(
          "px-3 py-2.5 text-sm leading-relaxed outline-none",
          minHeightClassName,
          "[&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold",
          "[&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-semibold",
          "[&_p]:mb-2 [&_p:last-child]:mb-0",
          "[&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-5",
          "[&_ol]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5",
          "empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)]",
        )}
      />
    </div>
  );
}
