import { useState } from "react";
import { toast } from "sonner";
import { CreditCard, Loader2, MessageCircle } from "lucide-react";
import { HandTick } from "@/components/craft";
import { formatPrice } from "@/data/catalog";
import { buildWhatsAppUrl } from "@/data/site";
import {
  forgetPayment,
  PaymentError,
  payWithRazorpay,
  rememberedPayment,
  type PaidOrder,
  type PaymentRequest,
} from "@/lib/razorpay";
import { SHIPPING_FEE_INR } from "@/lib/shipping";
import { paidOrderMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

interface PayNowButtonProps {
  request: PaymentRequest;
  /** Price of the piece(s) before shipping; the flat shipping fee is added on top. */
  amountInr: number;
  /** When set, the button is disabled and this sentence says why. */
  blockedReason?: string;
  /** Link to the piece and the customer's choices, repeated in the WhatsApp message after paying. */
  link: string;
  details?: Array<string | false | null | undefined>;
  /** Text and action for the link under the paid card. Defaults to buying the same piece again. */
  againLabel?: string;
  onStartAgain?: () => void;
  className?: string;
}

/** "Pay now" with Razorpay. After a verified payment it asks for the delivery address on WhatsApp. */
const PayNowButton = ({
  request,
  amountInr,
  blockedReason,
  link,
  details,
  againLabel = "Buy another one",
  onStartAgain,
  className,
}: PayNowButtonProps) => {
  const [busy, setBusy] = useState(false);
  // A payment already made for exactly this piece and choice (on this device) shows as paid, not as a new Pay button.
  const [paid, setPaid] = useState<PaidOrder | null>(() => rememberedPayment(request));

  const pay = async () => {
    if (busy || blockedReason) return;
    setBusy(true);
    try {
      const order = await payWithRazorpay(request, {
        onFailedAttempt: (reason) => toast.error(`${reason} You can try again or choose another way to pay.`),
      });
      setPaid(order);
      toast.success("Payment received. Thank you!");
    } catch (error) {
      const message = error instanceof PaymentError ? error.message : "Something went wrong. Please try again.";
      if (error instanceof PaymentError && error.cancelled) toast(message);
      else toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  if (paid) {
    const amount = paid.amountPaise / 100;
    const whatsappUrl = buildWhatsAppUrl(
      paidOrderMessage({
        label: paid.label,
        amountInr: amount,
        shippingInr: SHIPPING_FEE_INR,
        paymentId: paid.paymentId,
        link,
        details,
      }),
    );
    return (
      <div role="status" className={cn("rounded-[18px] border-[1.5px] border-dashed border-ink/40 bg-paper-light p-5", className)}>
        <p className="flex items-center gap-2 text-[18px] font-semibold">
          <HandTick className="h-7 w-7 text-madder" /> Paid {formatPrice(amount)}
        </p>
        <p className="mt-1 text-[14px] text-ink/70">Includes {formatPrice(SHIPPING_FEE_INR)} shipping.</p>
        <p className="mt-2 text-[15px] text-ink/80">
          Payment ID <span className="font-mono text-[14px]">{paid.paymentId}</span>. Send us your delivery address on
          WhatsApp and we will pack your order.
        </p>
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-stitch mt-4 w-full">
          <MessageCircle className="h-5 w-5" /> Send my address on WhatsApp
        </a>
        <button
          type="button"
          onClick={() => {
            forgetPayment(request);
            setPaid(null);
            onStartAgain?.();
          }}
          className="mt-3 text-[14px] text-ink/70 underline underline-offset-4 hover:text-madder"
        >
          {againLabel}
        </button>
      </div>
    );
  }

  const totalInr = amountInr + SHIPPING_FEE_INR;

  return (
    <div className={className}>
      <button type="button" onClick={pay} disabled={busy || Boolean(blockedReason)} aria-busy={busy} className="btn-rose w-full">
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <CreditCard className="h-5 w-5" />}
        {busy ? "Opening secure payment…" : `Pay ${formatPrice(totalInr)} now`}
      </button>
      <p className="mt-2 text-[14px] text-ink/70">
        {blockedReason ??
          `${formatPrice(amountInr)} + ${formatPrice(SHIPPING_FEE_INR)} shipping. UPI, cards and netbanking through Razorpay.`}
      </p>
    </div>
  );
};

export default PayNowButton;
