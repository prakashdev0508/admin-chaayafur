import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ProductFaq } from "@/types/product";

const MAX_PRODUCT_FAQS = 20;
const MAX_QUESTION_LENGTH = 300;
const MAX_ANSWER_LENGTH = 2000;

type ProductFaqEditorProps = {
  faqs: ProductFaq[];
  onChange: (faqs: ProductFaq[]) => void;
  disabled?: boolean;
};

export function ProductFaqEditor({
  faqs,
  onChange,
  disabled = false,
}: ProductFaqEditorProps) {
  const updateFaq = (index: number, patch: Partial<ProductFaq>) => {
    onChange(
      faqs.map((faq, i) => (i === index ? { ...faq, ...patch } : faq)),
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Label>FAQs</Label>
          <p className="mt-1 text-xs text-muted-foreground">
            Shown on the product page. Up to {MAX_PRODUCT_FAQS} questions.
          </p>
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">
          {faqs.length}/{MAX_PRODUCT_FAQS}
        </span>
      </div>

      {faqs.length === 0 ? (
        <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
          No FAQs yet. Add a question customers often ask about this product.
        </p>
      ) : (
        <div className="space-y-3">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="space-y-3 rounded-lg border bg-muted/10 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  FAQ {index + 1}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={disabled}
                  aria-label={`Remove FAQ ${index + 1}`}
                  onClick={() => onChange(faqs.filter((_, i) => i !== index))}
                >
                  <Trash2 />
                </Button>
              </div>
              <div className="space-y-2">
                <Label htmlFor={`faq-question-${index}`}>Question</Label>
                <Input
                  id={`faq-question-${index}`}
                  value={faq.question}
                  maxLength={MAX_QUESTION_LENGTH}
                  disabled={disabled}
                  placeholder="What wood is used in this table?"
                  onChange={(event) =>
                    updateFaq(index, { question: event.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`faq-answer-${index}`}>Answer</Label>
                <Textarea
                  id={`faq-answer-${index}`}
                  value={faq.answer}
                  maxLength={MAX_ANSWER_LENGTH}
                  disabled={disabled}
                  rows={3}
                  placeholder="This dining table is made from solid oak with a matte finish."
                  onChange={(event) =>
                    updateFaq(index, { answer: event.target.value })
                  }
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        disabled={disabled || faqs.length >= MAX_PRODUCT_FAQS}
        onClick={() => onChange([...faqs, { question: "", answer: "" }])}
      >
        <Plus />
        Add FAQ
      </Button>
    </div>
  );
}
