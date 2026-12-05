export const PHONES = ['8790564656', '8341004656'];

// One WhatsApp link for the whole site (Contact card, footer, floating button),
// opening a chat with the first number and a friendly greeting pre-filled.
const WHATSAPP_GREETING = "Hello! I'd like to know more about Happy Little Leaders preschool.";
export const WHATSAPP_URL = `https://wa.me/91${PHONES[0]}?text=${encodeURIComponent(WHATSAPP_GREETING)}`;

export const BRANCHES = [
  {
    name: 'Branch 1 — Chintalkunta',
    short: 'Chintalkunta',
    address: '44/A Janapriya Homes, Chintalkunta, Abhyudaya Nagar, Hyderabad – 500074',
    mapsEmbed:
      'https://www.google.com/maps?q=Janapriya+Homes+Chintalkunta+Abhyudaya+Nagar+Hyderabad+500074&output=embed',
    directions:
      'https://www.google.com/maps/dir/?api=1&destination=Janapriya+Homes+Chintalkunta+Abhyudaya+Nagar+Hyderabad+500074',
  },
  {
    name: 'Branch 2 — Vanasthalipuram',
    short: 'Vanasthalipuram',
    address: 'Plot No 110, FCI Colony, Vanasthalipuram, Hyderabad – 500070',
    mapsEmbed:
      'https://www.google.com/maps?q=Plot+No+110+FCI+Colony+Vanasthalipuram+Hyderabad+500070&output=embed',
    directions:
      'https://www.google.com/maps/dir/?api=1&destination=Plot+No+110+FCI+Colony+Vanasthalipuram+Hyderabad+500070',
  },
];
