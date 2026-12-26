const paths = {
  settings:
    "M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m8 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m-6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  close: "M6 6l12 12M18 6 6 18",
  check: "M5 12l4 4L19 6",
  window: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM3 9h18",
  scan: "M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3M7 12h10",
  shield: "M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5ZM9 12l2 2 4-5",
  open: "M7 17 17 7M9 7h8v8",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5m0-8h.01",
  alert: "M12 9v4m0 4h.01M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z",
  sparkle: "M12 3c.8 4.6 4.4 8.2 9 9-4.6.8-8.2 4.4-9 9-.8-4.6-4.4-8.2-9-9 4.6-.8 8.2-4.4 9-9Z",
  book: "M12 6c-2.5-1.5-5.5-1.8-9-1v13c3.5-.8 6.5-.5 9 1 2.5-1.5 5.5-1.8 9-1V5c-3.5-.8-6.5-.5-9 1Zm0 0v13",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  keyboard: "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8",
  play: "M8 6l10 6-10 6V6Z",
  reset: "M4 12a8 8 0 1 0 2.3-5.7L4 8.5M4 4v4.5h4.5",
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function BrandLogo({ size = 38 }: { size?: number }) {
  return (
    <svg
      className="brand-logo"
      width={size}
      height={size}
      viewBox="75 81 1104 1104"
      role="img"
      aria-label="AppLingo"
    >
      <path
        className="brand-logo-tile"
        d="M327 87H927C1063 87 1173 197 1173 333V933C1173 1069 1063 1179 927 1179H327C191 1179 81 1069 81 933V333C81 197 191 87 327 87Z"
      />
      <path
        className="brand-logo-primary"
        d="M566 222H688C733 222 771 248 793 292L1068 914C1101 985 1060 1042 1003 1042H870C799 1042 792 949 718 949H536C462 949 455 1042 384 1042H251C194 1042 153 985 186 914L461 292C483 248 521 222 566 222Z"
      />
      <path
        className="brand-logo-bubble"
        d="M489 574H540L613 443C619 432 633 432 639 443L713 574H762C823 574 872 623 872 684V746C872 807 823 856 762 856H515L443 921C434 929 420 920 425 909L450 847C407 831 378 792 378 746V684C378 623 428 574 489 574Z"
      />
      <path
        className="brand-logo-glyph"
        fillRule="evenodd"
        d="M536 640V626C536 617 544 609 553 609S570 617 570 626V640H631C640 640 648 647 648 656S640 673 631 673H613C605 699 593 720 578 736C594 747 609 754 628 760C637 762 643 772 640 781C637 790 628 795 619 792C593 784 572 772 553 758C532 774 506 786 476 793C467 795 458 790 455 781C453 772 459 763 468 760C490 754 510 746 528 735C513 719 501 698 494 673H471C462 673 455 665 455 656S462 640 471 640ZM528 673C534 689 543 702 553 714C564 702 573 688 580 673Z"
      />
      <path
        className="brand-logo-glyph"
        fillRule="evenodd"
        d="M718 654C724 641 743 641 750 654L808 767C813 776 809 786 801 790C792 795 782 791 778 783L764 755H704L691 782C687 791 677 795 668 790C660 786 656 776 660 768ZM719 721H749L734 690Z"
      />
    </svg>
  );
}
