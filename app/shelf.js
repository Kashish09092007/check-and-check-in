// Made-up numbers for the brand view, and the drawings on the shelf.
const counts = {
  cleanser:{place:29,unsure:38,toomany:52,feel:24,cost:21,forgot:47,noresult:12},
  moisturizer:{feel:96,cost:71,noresult:58,forgot:33,unsure:9,pack:22},
  sunscreen:{feel:128,forgot:64,cost:49,unsure:31,unavailable:7},
  treatment:{noresult:104,unsure:66,cost:58,improved:41,conflict:27,forgot:20}
};
const ART = {
  cleanser:'<path d="M20 30h36l6 72H14z" fill="#4aa3b8"/><path d="M44 30h12l6 72H46z" fill="#2f8297"/><rect x="23" y="14" width="30" height="17" rx="3" fill="#fff"/><rect x="24" y="52" width="26" height="24" rx="3" fill="#fff"/>',
  moisturizer:'<rect x="8" y="60" width="60" height="43" rx="9" fill="#f6b93b"/><path d="M48 60h11a9 9 0 0 1 9 9v25a9 9 0 0 1-9 9H48z" fill="#d99518"/><rect x="5" y="44" width="66" height="18" rx="5" fill="#fff"/><rect x="18" y="74" width="26" height="16" rx="3" fill="#fff"/>',
  sunscreen:'<path d="M16 6h44l-5 76H21z" fill="#ff7a4d"/><path d="M46 6h14l-5 76H45z" fill="#dd5528"/><rect x="21" y="82" width="34" height="21" rx="4" fill="#fff"/><circle cx="37" cy="40" r="12" fill="#ffe08a"/>',
  treatment:'<rect x="19" y="52" width="38" height="51" rx="7" fill="#9b5fc0"/><path d="M45 52h5a7 7 0 0 1 7 7v37a7 7 0 0 1-7 7h-5z" fill="#7a429d"/><rect x="28" y="36" width="20" height="17" fill="#fff"/><path d="M31 36V20a7 9 0 0 1 14 0v16z" fill="#35102c"/><rect x="24" y="68" width="20" height="18" rx="3" fill="#fff"/>',
  medicine:'<path d="M15 12h46l-6 74H21z" fill="#fff"/><path d="M15 12h46l-1.200 14H16.200z" fill="#c9d3da"/><path d="M33 38h10v10h10v10H43v10H33V58H23V48h10z" fill="#c62f3b"/><rect x="24" y="86" width="28" height="17" rx="3" fill="#6f8793"/>',
  other:'<rect x="16" y="38" width="44" height="65" rx="8" fill="#6d8f3f"/><path d="M47 38h5a8 8 0 0 1 8 8v49a8 8 0 0 1-8 8h-5z" fill="#527028"/><rect x="26" y="20" width="24" height="19" rx="4" fill="#fff"/><rect x="22" y="58" width="22" height="22" rx="3" fill="#fff"/>'
};
