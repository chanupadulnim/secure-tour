export type SriLankaCity = {
  name: string;
  district: string;
  latitude: number;
  longitude: number;
};

const sriLankaCities: SriLankaCity[] = [
  // Colombo District
  {
    name: "Colombo",
    district: "Colombo",
    latitude: 6.9271,
    longitude: 79.8612,
  },
  {
    name: "Dehiwala",
    district: "Colombo",
    latitude: 6.8528,
    longitude: 79.8655,
  },
  {
    name: "Moratuwa",
    district: "Colombo",
    latitude: 6.773,
    longitude: 79.8816,
  },
  {
    name: "Maharagama",
    district: "Colombo",
    latitude: 6.848,
    longitude: 79.9265,
  },
  {
    name: "Piliyandala",
    district: "Colombo",
    latitude: 6.801,
    longitude: 79.922,
  },
  { name: "Homagama", district: "Colombo", latitude: 6.844, longitude: 80.003 },
  { name: "Kottawa", district: "Colombo", latitude: 6.841, longitude: 79.965 },
  { name: "Nugegoda", district: "Colombo", latitude: 6.872, longitude: 79.889 },
  {
    name: "Battaramulla",
    district: "Colombo",
    latitude: 6.9,
    longitude: 79.918,
  },
  { name: "Kaduwela", district: "Colombo", latitude: 6.934, longitude: 79.984 },
  {
    name: "Avissawella",
    district: "Colombo",
    latitude: 6.955,
    longitude: 80.211,
  },
  { name: "Hanwella", district: "Colombo", latitude: 6.906, longitude: 80.084 },
  { name: "Padukka", district: "Colombo", latitude: 6.843, longitude: 80.091 },
  { name: "Kesbewa", district: "Colombo", latitude: 6.795, longitude: 79.939 },

  // Gampaha District
  {
    name: "Gampaha",
    district: "Gampaha",
    latitude: 7.0873,
    longitude: 80.0144,
  },
  {
    name: "Negombo",
    district: "Gampaha",
    latitude: 7.2083,
    longitude: 79.8358,
  },
  { name: "Wattala", district: "Gampaha", latitude: 6.989, longitude: 79.892 },
  { name: "Ja-Ela", district: "Gampaha", latitude: 7.075, longitude: 79.891 },
  {
    name: "Kadawatha",
    district: "Gampaha",
    latitude: 7.001,
    longitude: 79.954,
  },
  { name: "Kelaniya", district: "Gampaha", latitude: 6.955, longitude: 79.922 },
  { name: "Ragama", district: "Gampaha", latitude: 7.029, longitude: 79.917 },
  {
    name: "Minuwangoda",
    district: "Gampaha",
    latitude: 7.166,
    longitude: 79.953,
  },
  {
    name: "Nittambuwa",
    district: "Gampaha",
    latitude: 7.144,
    longitude: 80.096,
  },
  {
    name: "Veyangoda",
    district: "Gampaha",
    latitude: 7.157,
    longitude: 80.058,
  },
  {
    name: "Kiribathgoda",
    district: "Gampaha",
    latitude: 6.977,
    longitude: 79.929,
  },
  {
    name: "Divulapitiya",
    district: "Gampaha",
    latitude: 7.22,
    longitude: 80.017,
  },
  { name: "Mirigama", district: "Gampaha", latitude: 7.245, longitude: 80.125 },

  // Kalutara District
  {
    name: "Kalutara",
    district: "Kalutara",
    latitude: 6.5854,
    longitude: 79.9607,
  },
  {
    name: "Panadura",
    district: "Kalutara",
    latitude: 6.7132,
    longitude: 79.9042,
  },
  {
    name: "Horana",
    district: "Kalutara",
    latitude: 6.7159,
    longitude: 80.0626,
  },
  {
    name: "Beruwala",
    district: "Kalutara",
    latitude: 6.4788,
    longitude: 79.9828,
  },
  {
    name: "Aluthgama",
    district: "Kalutara",
    latitude: 6.433,
    longitude: 79.995,
  },
  {
    name: "Matugama",
    district: "Kalutara",
    latitude: 6.522,
    longitude: 80.114,
  },
  {
    name: "Bandaragama",
    district: "Kalutara",
    latitude: 6.715,
    longitude: 79.986,
  },
  { name: "Wadduwa", district: "Kalutara", latitude: 6.668, longitude: 79.924 },
  {
    name: "Agalawatta",
    district: "Kalutara",
    latitude: 6.54,
    longitude: 80.155,
  },
  {
    name: "Ingiriya",
    district: "Kalutara",
    latitude: 6.738,
    longitude: 80.178,
  },

  // Kandy District
  { name: "Kandy", district: "Kandy", latitude: 7.2906, longitude: 80.6337 },
  { name: "Peradeniya", district: "Kandy", latitude: 7.263, longitude: 80.594 },
  {
    name: "Katugastota",
    district: "Kandy",
    latitude: 7.329,
    longitude: 80.622,
  },
  {
    name: "Pilimathalawa",
    district: "Kandy",
    latitude: 7.261,
    longitude: 80.568,
  },
  { name: "Akurana", district: "Kandy", latitude: 7.366, longitude: 80.616 },
  { name: "Gampola", district: "Kandy", latitude: 7.164, longitude: 80.576 },
  {
    name: "Nawalapitiya",
    district: "Kandy",
    latitude: 7.052,
    longitude: 80.535,
  },
  { name: "Wattegama", district: "Kandy", latitude: 7.35, longitude: 80.683 },
  { name: "Digana", district: "Kandy", latitude: 7.3, longitude: 80.735 },
  {
    name: "Kadugannawa",
    district: "Kandy",
    latitude: 7.254,
    longitude: 80.527,
  },

  // Matale District
  { name: "Matale", district: "Matale", latitude: 7.4675, longitude: 80.6234 },
  {
    name: "Dambulla",
    district: "Matale",
    latitude: 7.8731,
    longitude: 80.6511,
  },
  { name: "Galewela", district: "Matale", latitude: 7.759, longitude: 80.568 },
  { name: "Ukuwela", district: "Matale", latitude: 7.424, longitude: 80.637 },
  { name: "Rattota", district: "Matale", latitude: 7.521, longitude: 80.686 },
  { name: "Naula", district: "Matale", latitude: 7.706, longitude: 80.653 },

  // Nuwara Eliya District
  {
    name: "Nuwara Eliya",
    district: "Nuwara Eliya",
    latitude: 6.9497,
    longitude: 80.7891,
  },
  {
    name: "Hatton",
    district: "Nuwara Eliya",
    latitude: 6.8916,
    longitude: 80.5955,
  },
  {
    name: "Talawakele",
    district: "Nuwara Eliya",
    latitude: 6.937,
    longitude: 80.658,
  },
  {
    name: "Nanu Oya",
    district: "Nuwara Eliya",
    latitude: 6.931,
    longitude: 80.716,
  },
  {
    name: "Ginigathena",
    district: "Nuwara Eliya",
    latitude: 6.996,
    longitude: 80.488,
  },
  {
    name: "Ragala",
    district: "Nuwara Eliya",
    latitude: 7.046,
    longitude: 80.877,
  },
  {
    name: "Kotagala",
    district: "Nuwara Eliya",
    latitude: 6.93,
    longitude: 80.625,
  },

  // Galle District
  { name: "Galle", district: "Galle", latitude: 6.0535, longitude: 80.221 },
  { name: "Hikkaduwa", district: "Galle", latitude: 6.1395, longitude: 80.101 },
  {
    name: "Ambalangoda",
    district: "Galle",
    latitude: 6.235,
    longitude: 80.053,
  },
  { name: "Elpitiya", district: "Galle", latitude: 6.291, longitude: 80.162 },
  { name: "Baddegama", district: "Galle", latitude: 6.167, longitude: 80.178 },
  { name: "Karapitiya", district: "Galle", latitude: 6.06, longitude: 80.239 },
  { name: "Ahangama", district: "Galle", latitude: 5.973, longitude: 80.363 },
  { name: "Udugama", district: "Galle", latitude: 6.174, longitude: 80.337 },

  // Matara District
  { name: "Matara", district: "Matara", latitude: 5.9549, longitude: 80.555 },
  { name: "Weligama", district: "Matara", latitude: 5.975, longitude: 80.429 },
  { name: "Mirissa", district: "Matara", latitude: 5.948, longitude: 80.459 },
  { name: "Akuressa", district: "Matara", latitude: 6.101, longitude: 80.48 },
  { name: "Dikwella", district: "Matara", latitude: 5.965, longitude: 80.695 },
  {
    name: "Kamburupitiya",
    district: "Matara",
    latitude: 6.077,
    longitude: 80.565,
  },
  { name: "Hakmana", district: "Matara", latitude: 6.091, longitude: 80.647 },
  {
    name: "Devinuwara",
    district: "Matara",
    latitude: 5.929,
    longitude: 80.589,
  },

  // Hambantota District
  {
    name: "Hambantota",
    district: "Hambantota",
    latitude: 6.1429,
    longitude: 81.1212,
  },
  {
    name: "Tangalle",
    district: "Hambantota",
    latitude: 6.024,
    longitude: 80.795,
  },
  {
    name: "Tissamaharama",
    district: "Hambantota",
    latitude: 6.284,
    longitude: 81.286,
  },
  {
    name: "Beliatta",
    district: "Hambantota",
    latitude: 6.048,
    longitude: 80.735,
  },
  {
    name: "Ambalantota",
    district: "Hambantota",
    latitude: 6.118,
    longitude: 81.028,
  },
  {
    name: "Kataragama",
    district: "Hambantota",
    latitude: 6.413,
    longitude: 81.333,
  },
  {
    name: "Weeraketiya",
    district: "Hambantota",
    latitude: 6.083,
    longitude: 80.817,
  },
  {
    name: "Sooriyawewa",
    district: "Hambantota",
    latitude: 6.36,
    longitude: 81.001,
  },

  // Jaffna District
  { name: "Jaffna", district: "Jaffna", latitude: 9.6615, longitude: 80.0255 },
  { name: "Nallur", district: "Jaffna", latitude: 9.675, longitude: 80.037 },
  {
    name: "Chavakachcheri",
    district: "Jaffna",
    latitude: 9.661,
    longitude: 80.162,
  },
  {
    name: "Point Pedro",
    district: "Jaffna",
    latitude: 9.8167,
    longitude: 80.2333,
  },
  { name: "Kopay", district: "Jaffna", latitude: 9.711, longitude: 80.064 },
  { name: "Chankanai", district: "Jaffna", latitude: 9.744, longitude: 79.957 },
  {
    name: "Tellippalai",
    district: "Jaffna",
    latitude: 9.783,
    longitude: 80.02,
  },

  // Kilinochchi District
  {
    name: "Kilinochchi",
    district: "Kilinochchi",
    latitude: 9.3803,
    longitude: 80.377,
  },
  { name: "Pallai", district: "Kilinochchi", latitude: 9.55, longitude: 80.35 },
  {
    name: "Paranthan",
    district: "Kilinochchi",
    latitude: 9.605,
    longitude: 80.401,
  },
  {
    name: "Poonakary",
    district: "Kilinochchi",
    latitude: 9.5,
    longitude: 80.2,
  },

  // Mannar District
  { name: "Mannar", district: "Mannar", latitude: 8.981, longitude: 79.904 },
  { name: "Talaimannar", district: "Mannar", latitude: 9.1, longitude: 79.733 },
  { name: "Murunkan", district: "Mannar", latitude: 8.85, longitude: 80.0 },
  { name: "Madhu", district: "Mannar", latitude: 8.855, longitude: 80.205 },

  // Vavuniya District
  {
    name: "Vavuniya",
    district: "Vavuniya",
    latitude: 8.7542,
    longitude: 80.4982,
  },
  { name: "Nedunkeni", district: "Vavuniya", latitude: 9.02, longitude: 80.6 },
  {
    name: "Cheddikulam",
    district: "Vavuniya",
    latitude: 8.65,
    longitude: 80.35,
  },

  // Mullaitivu District
  {
    name: "Mullaitivu",
    district: "Mullaitivu",
    latitude: 9.2671,
    longitude: 80.8142,
  },
  {
    name: "Puthukkudiyiruppu",
    district: "Mullaitivu",
    latitude: 9.316,
    longitude: 80.681,
  },
  {
    name: "Oddusuddan",
    district: "Mullaitivu",
    latitude: 9.18,
    longitude: 80.63,
  },
  { name: "Mankulam", district: "Mullaitivu", latitude: 9.1, longitude: 80.47 },

  // Batticaloa District
  {
    name: "Batticaloa",
    district: "Batticaloa",
    latitude: 7.731,
    longitude: 81.6747,
  },
  {
    name: "Kattankudy",
    district: "Batticaloa",
    latitude: 7.686,
    longitude: 81.72,
  },
  {
    name: "Eravur",
    district: "Batticaloa",
    latitude: 7.778,
    longitude: 81.603,
  },
  {
    name: "Valachchenai",
    district: "Batticaloa",
    latitude: 7.916,
    longitude: 81.525,
  },
  {
    name: "Vakarai",
    district: "Batticaloa",
    latitude: 8.16,
    longitude: 81.433,
  },

  // Ampara District
  { name: "Ampara", district: "Ampara", latitude: 7.2966, longitude: 81.682 },
  { name: "Kalmunai", district: "Ampara", latitude: 7.409, longitude: 81.834 },
  {
    name: "Akkaraipattu",
    district: "Ampara",
    latitude: 7.216,
    longitude: 81.856,
  },
  { name: "Pottuvil", district: "Ampara", latitude: 6.875, longitude: 81.83 },
  {
    name: "Sammanthurai",
    district: "Ampara",
    latitude: 7.362,
    longitude: 81.797,
  },
  { name: "Nintavur", district: "Ampara", latitude: 7.355, longitude: 81.855 },
  { name: "Uhana", district: "Ampara", latitude: 7.364, longitude: 81.628 },

  // Trincomalee District
  {
    name: "Trincomalee",
    district: "Trincomalee",
    latitude: 8.5874,
    longitude: 81.2152,
  },
  {
    name: "Kinniya",
    district: "Trincomalee",
    latitude: 8.497,
    longitude: 81.181,
  },
  {
    name: "Muttur",
    district: "Trincomalee",
    latitude: 8.445,
    longitude: 81.268,
  },
  {
    name: "Kantale",
    district: "Trincomalee",
    latitude: 8.364,
    longitude: 80.968,
  },
  {
    name: "Nilaveli",
    district: "Trincomalee",
    latitude: 8.695,
    longitude: 81.189,
  },
  {
    name: "China Bay",
    district: "Trincomalee",
    latitude: 8.55,
    longitude: 81.19,
  },

  // Kurunegala District
  {
    name: "Kurunegala",
    district: "Kurunegala",
    latitude: 7.4863,
    longitude: 80.3623,
  },
  {
    name: "Kuliyapitiya",
    district: "Kurunegala",
    latitude: 7.468,
    longitude: 80.041,
  },
  {
    name: "Narammala",
    district: "Kurunegala",
    latitude: 7.432,
    longitude: 80.21,
  },
  {
    name: "Pannala",
    district: "Kurunegala",
    latitude: 7.331,
    longitude: 80.018,
  },
  {
    name: "Wariyapola",
    district: "Kurunegala",
    latitude: 7.628,
    longitude: 80.235,
  },
  {
    name: "Mawathagama",
    district: "Kurunegala",
    latitude: 7.414,
    longitude: 80.321,
  },
  {
    name: "Alawwa",
    district: "Kurunegala",
    latitude: 7.288,
    longitude: 80.246,
  },
  {
    name: "Giriulla",
    district: "Kurunegala",
    latitude: 7.328,
    longitude: 80.127,
  },
  {
    name: "Polgahawela",
    district: "Kurunegala",
    latitude: 7.332,
    longitude: 80.298,
  },
  {
    name: "Melsiripura",
    district: "Kurunegala",
    latitude: 7.65,
    longitude: 80.5,
  },

  // Puttalam District
  {
    name: "Puttalam",
    district: "Puttalam",
    latitude: 8.0362,
    longitude: 79.8283,
  },
  {
    name: "Chilaw",
    district: "Puttalam",
    latitude: 7.5758,
    longitude: 79.7953,
  },
  {
    name: "Wennappuwa",
    district: "Puttalam",
    latitude: 7.35,
    longitude: 79.85,
  },
  {
    name: "Nattandiya",
    district: "Puttalam",
    latitude: 7.408,
    longitude: 79.869,
  },
  { name: "Dankotuwa", district: "Puttalam", latitude: 7.3, longitude: 79.89 },
  { name: "Anamaduwa", district: "Puttalam", latitude: 7.88, longitude: 80.01 },
  { name: "Marawila", district: "Puttalam", latitude: 7.41, longitude: 79.83 },
  {
    name: "Madurankuliya",
    district: "Puttalam",
    latitude: 8.05,
    longitude: 79.85,
  },

  // Anuradhapura District
  {
    name: "Anuradhapura",
    district: "Anuradhapura",
    latitude: 8.3114,
    longitude: 80.4037,
  },
  {
    name: "Kekirawa",
    district: "Anuradhapura",
    latitude: 8.038,
    longitude: 80.597,
  },
  {
    name: "Medawachchiya",
    district: "Anuradhapura",
    latitude: 8.54,
    longitude: 80.495,
  },
  {
    name: "Eppawala",
    district: "Anuradhapura",
    latitude: 8.13,
    longitude: 80.73,
  },
  {
    name: "Thambuttegama",
    district: "Anuradhapura",
    latitude: 8.15,
    longitude: 80.3,
  },
  {
    name: "Nochchiyagama",
    district: "Anuradhapura",
    latitude: 8.266,
    longitude: 80.2,
  },
  {
    name: "Galenbindunuwewa",
    district: "Anuradhapura",
    latitude: 8.575,
    longitude: 80.69,
  },
  {
    name: "Mihintale",
    district: "Anuradhapura",
    latitude: 8.35,
    longitude: 80.51,
  },

  // Polonnaruwa District
  {
    name: "Polonnaruwa",
    district: "Polonnaruwa",
    latitude: 7.9403,
    longitude: 81.0188,
  },
  {
    name: "Kaduruwela",
    district: "Polonnaruwa",
    latitude: 7.933,
    longitude: 81.0,
  },
  {
    name: "Hingurakgoda",
    district: "Polonnaruwa",
    latitude: 8.04,
    longitude: 80.95,
  },
  {
    name: "Medirigiriya",
    district: "Polonnaruwa",
    latitude: 8.15,
    longitude: 80.97,
  },
  {
    name: "Manampitiya",
    district: "Polonnaruwa",
    latitude: 7.9,
    longitude: 81.2,
  },

  // Badulla District
  { name: "Badulla", district: "Badulla", latitude: 6.9934, longitude: 81.055 },
  {
    name: "Bandarawela",
    district: "Badulla",
    latitude: 6.829,
    longitude: 80.988,
  },
  { name: "Haputale", district: "Badulla", latitude: 6.765, longitude: 80.952 },
  { name: "Ella", district: "Badulla", latitude: 6.8667, longitude: 81.0466 },
  { name: "Diyatalawa", district: "Badulla", latitude: 6.8, longitude: 80.958 },
  { name: "Welimada", district: "Badulla", latitude: 6.906, longitude: 80.914 },
  {
    name: "Mahiyanganaya",
    district: "Badulla",
    latitude: 7.33,
    longitude: 80.99,
  },
  { name: "Passara", district: "Badulla", latitude: 6.938, longitude: 81.151 },
  { name: "Hali-Ela", district: "Badulla", latitude: 6.95, longitude: 81.035 },

  // Monaragala District
  {
    name: "Monaragala",
    district: "Monaragala",
    latitude: 6.8728,
    longitude: 81.3507,
  },
  {
    name: "Wellawaya",
    district: "Monaragala",
    latitude: 6.737,
    longitude: 81.103,
  },
  { name: "Bibile", district: "Monaragala", latitude: 7.165, longitude: 81.22 },
  {
    name: "Buttala",
    district: "Monaragala",
    latitude: 6.75,
    longitude: 81.235,
  },
  {
    name: "Kataragama",
    district: "Monaragala",
    latitude: 6.413,
    longitude: 81.333,
  },
  {
    name: "Siyambalanduwa",
    district: "Monaragala",
    latitude: 6.91,
    longitude: 81.56,
  },
  {
    name: "Thanamalwila",
    district: "Monaragala",
    latitude: 6.438,
    longitude: 81.133,
  },

  // Ratnapura District
  {
    name: "Ratnapura",
    district: "Ratnapura",
    latitude: 6.6828,
    longitude: 80.3992,
  },
  { name: "Balangoda", district: "Ratnapura", latitude: 6.65, longitude: 80.7 },
  {
    name: "Embilipitiya",
    district: "Ratnapura",
    latitude: 6.343,
    longitude: 80.848,
  },
  {
    name: "Eheliyagoda",
    district: "Ratnapura",
    latitude: 6.85,
    longitude: 80.26,
  },
  {
    name: "Pelmadulla",
    district: "Ratnapura",
    latitude: 6.62,
    longitude: 80.545,
  },
  { name: "Kuruwita", district: "Ratnapura", latitude: 6.78, longitude: 80.37 },
  {
    name: "Kahawatta",
    district: "Ratnapura",
    latitude: 6.58,
    longitude: 80.565,
  },
  {
    name: "Godakawela",
    district: "Ratnapura",
    latitude: 6.51,
    longitude: 80.65,
  },

  // Kegalle District
  {
    name: "Kegalle",
    district: "Kegalle",
    latitude: 7.2513,
    longitude: 80.3464,
  },
  {
    name: "Mawanella",
    district: "Kegalle",
    latitude: 7.252,
    longitude: 80.446,
  },
  {
    name: "Warakapola",
    district: "Kegalle",
    latitude: 7.231,
    longitude: 80.199,
  },
  { name: "Rambukkana", district: "Kegalle", latitude: 7.32, longitude: 80.39 },
  { name: "Ruwanwella", district: "Kegalle", latitude: 7.05, longitude: 80.25 },
  { name: "Yatiyantota", district: "Kegalle", latitude: 7.03, longitude: 80.3 },
  { name: "Dehiowita", district: "Kegalle", latitude: 6.97, longitude: 80.27 },
  {
    name: "Deraniyagala",
    district: "Kegalle",
    latitude: 6.93,
    longitude: 80.34,
  },
];

export default sriLankaCities;
