import type { HTMLAttributes, ReactNode } from "react";

/** A glass panel. */
export function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`glass rounded-2xl p-5 ${className}`.trim()} {...props} />;
}

interface HeadingProps {
  as?: "h1" | "h2" | "h3";
  className?: string;
  children: ReactNode;
  id?: string;
  /** Small pixel-font label shown above the heading. */
  eyebrow?: string;
}

/** Page and section headings. */
export function Heading({ as: Tag = "h2", className = "", children, id, eyebrow }: HeadingProps) {
  const size = Tag === "h1" ? "text-2xl sm:text-[28px]" : "text-lg";
  return (
    <div className="flex flex-col gap-1.5">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <Tag id={id} className={`font-semibold leading-tight tracking-tight text-white ${size} ${className}`.trim()}>
        {children}
      </Tag>
    </div>
  );
}
