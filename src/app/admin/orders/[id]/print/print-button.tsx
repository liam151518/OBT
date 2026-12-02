"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-9 items-center rounded-[8px] bg-[#161616] px-4 text-[13px] font-medium text-white hover:bg-black"
    >
      Print delivery slip
    </button>
  );
}
