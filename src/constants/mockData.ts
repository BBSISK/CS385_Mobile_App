/**
 * Builds a phone-sized Unsplash image URL (600 px wide, compressed) from a photo ID.
 * `fm=jpg` forces JPEG: with `auto=format` Unsplash may send AVIF, which Expo Go on Android
 * can't always display.
 * All item photos are free to use under the Unsplash License; credits are in
 * docs/image-credits.md and on each item's `imageCredit`.
 */
export const unsplash = (photoId: string) =>
  `https://images.unsplash.com/${photoId}?w=600&q=70&fm=jpg&fit=crop`;

/**
 * Photo for each Browse category tile (free under the Unsplash License; see docs/image-credits.md).
 * Every listable type has one. "Scarves & hats" (and the older "Accessories" type) use the silk
 * scarf photo. If a type is ever added without a photo, its tile shows an icon instead.
 */
export const categoryImages: Record<
  string,
  { image: string; photographer: string; source: string }
> = {
  Tops: {
    image: unsplash('photo-1792566369566-e13018cfdca0'),
    photographer: 'AZUKI .V',
    source: 'https://unsplash.com/photos/folded-t-shirts-in-color-gradient-ZVxatxTWrxw',
  },
  Bottoms: {
    image: unsplash('photo-1567281280539-ef3e12f49370'),
    photographer: 'Jordyn Weber',
    source: 'https://unsplash.com/photos/blue-denim-jeans-rSlRMiQ4u14',
  },
  Outerwear: {
    image: unsplash('photo-1773217509556-d64efab5f150'),
    photographer: 'Kamilla Isalieva',
    source:
      'https://unsplash.com/photos/various-coats-and-jackets-hanging-on-a-closet-rack-Byk1g2DPQcI',
  },
  Dresses: {
    image: unsplash('photo-1583316174775-bd6dc0e9f298'),
    photographer: 'Markus Winkler',
    source: 'https://unsplash.com/photos/womens-assorted-color-floral-dress-1lmPFQ7ZXeM',
  },
  Footwear: {
    image: unsplash('photo-1675626400054-78f95a8d7c75'),
    photographer: 'Derrick Payton',
    source:
      'https://unsplash.com/photos/a-pair-of-sneakers-with-blue-and-white-accents-LVmR_Pusqtg',
  },
  Accessories: {
    image: unsplash('photo-1777795530497-205664bbd965'),
    photographer: 'Branislav Rodman',
    source:
      'https://unsplash.com/photos/a-white-bust-with-a-colorful-scarf-draped-around-it-XJJRjzkYTiY',
  },
  Bags: {
    image: unsplash('photo-1758818005874-f555e0932ef3'),
    photographer: 'reza abdollahi',
    source: 'https://unsplash.com/photos/a-textured-leather-tote-bag-with-tan-handles-A3CTF4T_erU',
  },
  'Belts & other': {
    image: unsplash('photo-1772668484294-ea21ccad1446'),
    photographer: 'Pedro Bune',
    source:
      'https://unsplash.com/photos/wall-of-many-colorful-leather-belts-with-buckles-Zq2qXOrRaEE',
  },
  // Electrical
  Laptops: {
    image: unsplash('photo-1737301214226-3f959016436f'),
    photographer: 'Jakub Żerdzicki',
    source: 'https://unsplash.com/photos/a-laptop-computer-sitting-on-top-of-a-desk-wX062bi-T50',
  },
  'Tablets & e-readers': {
    image: unsplash('photo-1594498257673-9f36b767286c'),
    photographer: 'César Abner Martínez Aguilar',
    source: 'https://unsplash.com/photos/person-holding-black-e-book-reader-RfLFAK6zRo0',
  },
  Phones: {
    image: unsplash('photo-1729860649454-8e107bbf0d19'),
    photographer: 'appshunter.io',
    source: 'https://unsplash.com/photos/a-cell-phone-sitting-on-top-of-a-wooden-table-RvAzjmysKYk',
  },
  'Monitors & IT accessories': {
    image: unsplash('photo-1764588029885-d115de3bda1e'),
    photographer: 'Martin Katler',
    source:
      'https://unsplash.com/photos/computer-setup-with-monitor-keyboard-and-mouse-dUJWL1s6B8Q',
  },
  'Headphones & speakers': {
    image: unsplash('photo-1793270705645-76aec01033dc'),
    photographer: 'Amanz',
    source: 'https://unsplash.com/photos/modern-grey-headphones-with-red-light-n6xqDVfQh2E',
  },
  'Kitchen appliances': {
    image: unsplash('photo-1789304140039-8a072a77d343'),
    photographer: 'Niko Caelis',
    source: 'https://unsplash.com/photos/kettle-and-kitchen-appliances-on-counter-keyZ3wEeReI',
  },
  'Lamps & fans': {
    image: unsplash('photo-1522771739844-6a9f6d5f14af'),
    photographer: 'Christopher Jolly',
    source: 'https://unsplash.com/photos/black-table-lamp-on-nightstand-GqbU78bdJFM',
  },
  'Mini fridges': {
    image: unsplash('photo-1759772238095-d1ed3f036ad5'),
    photographer: 'Illia Horokhovsky',
    source: 'https://unsplash.com/photos/white-refrigerator-with-drinks-on-top-vaMTThpmTZI',
  },
  // Books
  Textbooks: {
    image: unsplash('photo-1776278705079-b2090290994e'),
    photographer: 'Compagnons',
    source: 'https://unsplash.com/photos/stack-of-books-on-a-table-U3NvR6JJuiw',
  },
  Hardbacks: {
    image: unsplash('photo-1790847671594-53812098aeeb'),
    photographer: 'Annie Spratt',
    source: 'https://unsplash.com/photos/vintage-hardcover-books-on-shelf-m8WF7CmV_Ds',
  },
  Paperbacks: {
    image: unsplash('photo-1610116306796-6fea9f4fae38'),
    photographer: 'Gülfer ERGİN',
    source: 'https://unsplash.com/photos/pile-of-open-paperback-books-LUGuCtvlk1Q',
  },
};

categoryImages['Scarves & hats'] = categoryImages.Accessories;

export const items = [
  {
    id: '1',
    ownerId: 'randomuser99',
    ownerName: 'randomuser99',
    title: 'Denim jacket',
    image: unsplash('photo-1602515931029-16b4a8ff505a'),
    imageCredit: {
      photographer: 'LOGAN WEAVER',
      source: 'https://unsplash.com/photos/blue-denim-button-up-jacket--sM7LOq1_eU',
    },
    condition: 'Good',
    size: 'M',
    category: 'Women',
    subcategory: 'Outerwear',
    status: 'Active',
    uploaded: '3 hours ago',
    description:
      'Lightly worn jacket. Plenty of wear left! Doesn’t fit me anymore so want to donate.',
    pickup: 'Tierney Building, 9am on Mondays',
  },
  {
    id: '2',
    ownerId: 'anotheruser03',
    ownerName: 'anotheruser03',
    title: 'Rugby jersey',
    image: unsplash('photo-1731341869734-f4cf8fe43a33'),
    imageCredit: {
      photographer: 'Samuel Yongbo Kwon',
      source:
        'https://unsplash.com/photos/a-football-jersey-hangs-in-the-corner-of-a-room-7796gicbWKA',
    },
    condition: 'Like new',
    size: 'L',
    category: 'Sportswear',
    subcategory: 'Tops',
    status: 'Active',
    uploaded: '1 day ago',
    description: 'Worn once. Washed and ready to go.',
    pickup: 'Students’ Union, 1pm on Wednesdays',
  },
  {
    id: '3',
    ownerId: 'imsosustainable',
    ownerName: 'imsosustainable',
    title: 'Wool coat',
    image: unsplash('photo-1565532070333-43edd7d75c90'),
    imageCredit: {
      photographer: 'Baby Natur',
      source: 'https://unsplash.com/photos/hanged-yellow-coat-ibTHy8t7JvM',
    },
    condition: 'Fair',
    size: 'S',
    category: 'Men',
    subcategory: 'Outerwear',
    status: 'Liked',
    uploaded: '2 days ago',
    description: 'Warm winter coat with a small mark on one sleeve.',
    pickup: 'Library entrance, 5pm on Fridays',
  },
  {
    id: '4',
    ownerId: 'username123',
    ownerName: 'username123',
    title: 'Silk scarf',
    image: unsplash('photo-1777795530497-205664bbd965'),
    imageCredit: {
      photographer: 'Branislav Rodman',
      source:
        'https://unsplash.com/photos/a-white-bust-with-a-colorful-scarf-draped-around-it-XJJRjzkYTiY',
    },
    condition: 'New',
    size: 'One size',
    category: 'Designer',
    subcategory: 'Accessories',
    status: 'Completed',
    uploaded: '5 days ago',
    description: 'Never worn, still has tags.',
    pickup: 'Arts Building, 11am on Tuesdays',
  },
  {
    id: '5',
    ownerId: 'username123',
    ownerName: 'username123',
    title: 'Running shorts',
    image: unsplash('photo-1612032882906-2fa6f7b5f30f'),
    imageCredit: {
      photographer: 'Philip Strong',
      source:
        'https://unsplash.com/photos/man-in-black-shorts-running-on-track-field-during-daytime-SQvRd2EVqLM',
    },
    condition: 'Good',
    size: 'M',
    category: 'Sportswear',
    subcategory: 'Bottoms',
    status: 'Active',
    uploaded: '1 week ago',
    description: 'Lightweight shorts, good for training.',
    pickup: 'Sports Centre, 6pm on Thursdays',
  },
  {
    id: '6',
    ownerId: 'username123',
    ownerName: 'username123',
    title: 'Linen shirt',
    image: unsplash('photo-1740711152088-88a009e877bb'),
    imageCredit: {
      photographer: 'Robert Richman',
      source: 'https://unsplash.com/photos/a-blue-shirt-hanging-on-a-white-wall-vcTKFYNZop4',
    },
    condition: 'Like new',
    size: 'L',
    category: 'Men',
    subcategory: 'Tops',
    status: 'Active',
    uploaded: '1 week ago',
    description: 'Breathable shirt, perfect for summer.',
    pickup: 'Science Building, 10am on Mondays',
  },
];

export const transactions = [
  {
    id: 't1',
    recipient: 'randomuser99',
    itemName: 'Silk scarf',
    date: '26/11/2026',
    feedback: false,
  },
  {
    id: 't2',
    recipient: 'randomuser99',
    itemName: 'Linen shirt',
    date: '24/11/2026',
    feedback: true,
  },
];

export const scheduled = [
  {
    id: 's1',
    user: 'randomuser99',
    itemName: 'Denim jacket',
    location: 'TSI Building',
    time: '10:15am 12/11/2026',
  },
  {
    id: 's2',
    user: 'randomuser99',
    itemName: 'Wool coat',
    location: 'TSI Building',
    time: '10:15am 12/11/2026',
  },
];

export const user = {
  username: 'username123',
  points: 10000,
  itemsDonated: 7,
  reviewAverage: 4.8,
  reviewCount: 7,
  co2Saved: 36,
};

export const reviews = [
  {
    id: 'r1',
    user: 'randomuser99',
    rating: 5,
    time: '4 days ago',
    comment: 'Item as described and great communication from donor!',
  },
  {
    id: 'r2',
    user: 'anotheruser03',
    rating: 5,
    time: '2 weeks ago',
    comment: 'Item as described and great communication from donor!',
  },
  {
    id: 'r3',
    user: 'imsosustainable',
    rating: 4,
    time: '5 weeks ago',
    comment: 'Item as described and great communication from donor!',
  },
  {
    id: 'r4',
    user: 'reducereuserecycler',
    rating: 5,
    time: '8 weeks ago',
    comment: 'Item as described and great communication from donor!',
  },
  {
    id: 'r5',
    user: 'maynoothstudent26',
    rating: 5,
    time: '10 weeks ago',
    comment: 'Item as described and great communication from donor!',
  },
];

export const notifications = [
  { id: 'n1', type: 'request', user: 'randomuser99', time: '17 minutes ago' },
  { id: 'n2', type: 'like', user: 'randomuser99', time: '18 minutes ago' },
  { id: 'n3', type: 'like', user: 'anotheruser03', time: '52 minutes ago' },
  { id: 'n4', type: 'like', user: 'imsosustainable', time: '2 hours ago' },
  { id: 'n5', type: 'like', user: 'imsosustainable', time: '2 hours ago' },
  { id: 'n6', type: 'request', user: 'reducereuserecycler', time: '1 day ago' },
  { id: 'n7', type: 'like', user: 'maynoothstudent26', time: '1 day ago' },
  { id: 'n8', type: 'like', user: 'maynoothstudent26', time: '1 day ago' },
  { id: 'n9', type: 'like', user: 'maynoothstudent26', time: '1 day ago' },
];
