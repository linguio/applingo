const paths = {
  settings: "M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m8 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m-6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  keyboard: "M5 5h14q3 0 3 3v8q0 3-3 3H5q-3 0-3-3V8q0-3 3-3ZM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8",
  window: "M6 4h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V7q0-3 3-3ZM3 9h18M7 6.5h.1",
  scan: "M3 8V6q0-3 3-3h2m8 0h2q3 0 3 3v2m0 8v2q0 3-3 3h-2m-8 0H6q-3 0-3-3v-2M7 9h10M7 12h7M7 15h9",
  shield: "M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5ZM9 12l2 2 4-5",
  sparkle: "M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z",
  book: "M12 7Q10 4 3 5v14q7-1 9 2 2-3 9-2V5q-7-1-9 2v14",
  info: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 11v5m0-9v.2",
  open: "M6 18 18 6M8 6h10v10",
  check: "M5 12l4 4L19 6",
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

export function BrandLogo({ size = 46 }: { size?: number }) {
  return (
    <svg className="brand-logo" width={size} height={size} viewBox="75 81 1104 1104" role="img" aria-label="AppLingo">
      <path className="logo-tile" d="M327 87H927C1063 87 1173 197 1173 333V933C1173 1069 1063 1179 927 1179H327C191 1179 81 1069 81 933V333C81 197 191 87 327 87Z" />
      <path className="logo-mark" d="M566 222H688C733 222 771 248 793 292L1068 914C1101 985 1060 1042 1003 1042H870C799 1042 792 949 718 949H536C462 949 455 1042 384 1042H251C194 1042 153 985 186 914L461 292C483 248 521 222 566 222Z" />
      <path className="logo-tile" d="M489 574H540L613 443C619 432 633 432 639 443L713 574H762C823 574 872 623 872 684V746C872 807 823 856 762 856H515L443 921C434 929 420 920 425 909L450 847C407 831 378 792 378 746V684C378 623 428 574 489 574Z" />
      <path className="logo-mark" fillRule="evenodd" d="M536 640V626C536 617 544 609 553 609S570 617 570 626V640H631C640 640 648 647 648 656S640 673 631 673H613C605 699 593 720 578 736C594 747 609 754 628 760C637 762 643 772 640 781C637 790 628 795 619 792C593 784 572 772 553 758C532 774 506 786 476 793C467 795 458 790 455 781C453 772 459 763 468 760C490 754 510 746 528 735C513 719 501 698 494 673H471C462 673 455 665 455 656S462 640 471 640ZM528 673C534 689 543 702 553 714C564 702 573 688 580 673Z" />
      <path className="logo-mark" fillRule="evenodd" d="M718 654C724 641 743 641 750 654L808 767C813 776 809 786 801 790C792 795 782 791 778 783L764 755H704L691 782C687 791 677 795 668 790C660 786 656 776 660 768ZM719 721H749L734 690Z" />
    </svg>
  );
}

export function WindowIllustration() {
  return (
    <svg className="illustration" viewBox="0 0 200 140" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="aurora" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="var(--mist-blue)" />
          <stop offset=".45" stopColor="var(--lavender)" />
          <stop offset="1" stopColor="var(--ice)" />
        </linearGradient>
      </defs>
      <rect x="16" y="14" width="168" height="112" rx="18" fill="var(--key)" stroke="currentColor" strokeWidth="2" />
      <path d="M17 38h166" stroke="currentColor" />
      <path d="M30 26h.1m10 0h.1m10 0h.1" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M36 55h80M36 72h116M36 89h94M36 106h60" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
      <path d="M9 41V26Q9 7 28 7h20m104 0h20q19 0 19 19v15m0 58v15q0 19-19 19h-20m-104 0H28Q9 133 9 114V99"
        stroke="url(#aurora)" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}
