import Image from "next/image";

import { cn } from "@/lib/utils";

const Logo = ({ className }: { className?: string }) => (
  <span className="inline-flex items-center gap-2.5">
    <Image
      src="/logo.svg"
      width={700}
      height={100}
      alt="Converge Solutions"
      priority
      className={cn("w-auto h-10", className)}
    />
  </span>
);

export default Logo;
