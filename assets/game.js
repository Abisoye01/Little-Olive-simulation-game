(() => {
  "use strict";

  const THREE = window.THREE;
  const $ = (id) => document.getElementById(id);
  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const hex = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));

  if (!THREE || !THREE.WebGLRenderer) {
    $("loading-screen").innerHTML =
      '<div class="loading-mark">lo</div><div class="loading-title">This device could not start the 3D world.</div><div class="loading-caption">TRY A BROWSER WITH WEBGL ENABLED</div>';
    return;
  }

  const recipes = [
    { id: "soup", name: "Slow Sunday tomato soup", icon: "◉", price: 18, cost: 5, needs: { tomatoes: 2, herbs: 1 }, description: "Summer tomatoes · garden basil" },
    { id: "pasta", name: "Sun-drenched garden pasta", icon: "⌘", price: 23, cost: 7, needs: { tomatoes: 1, pasta: 2, herbs: 1 }, description: "House-made pasta · ripe tomato" },
    { id: "salad", name: "Little green market salad", icon: "✿", price: 16, cost: 4, needs: { greens: 2, herbs: 1 }, description: "Tender greens · lemon vinaigrette" },
    { id: "toast", name: "Avocado & olive toast", icon: "◒", price: 17, cost: 4, needs: { bread: 1, greens: 1 }, description: "Warm sourdough · whipped avocado" },
    { id: "lemonade", name: "Honey-lime garden fizz", icon: "◔", price: 14, cost: 3, needs: { lemons: 2 }, description: "Fresh lemon · a little local honey" },
    { id: "risotto", name: "Wild mushroom risotto", icon: "✧", price: 29, cost: 9, needs: { rice: 2, mushrooms: 2, cheese: 1 } },
    { id: "pancakes", name: "Blueberry morning pancakes", icon: "◍", price: 24, cost: 7, needs: { flour: 2, eggs: 1, milk: 1, berries: 1 } },
    { id: "apple-pie", name: "Warm orchard apple pie", icon: "⌂", price: 27, cost: 8, needs: { flour: 2, apples: 2, sugar: 1 } },
    { id: "latte", name: "Honey oat-milk latte", icon: "☕", price: 16, cost: 5, needs: { coffee: 1, milk: 1, honey: 1 } },
    { id: "pizza", name: "Wood-fired garden pizza", icon: "◉", price: 31, cost: 10, needs: { flour: 2, tomatoes: 1, cheese: 2, herbs: 1 } },
    { id: "mushroom-toast", name: "Creamy mushroom toast", icon: "♨", price: 22, cost: 7, needs: { bread: 1, mushrooms: 2, cheese: 1 } },
    { id: "salmon-bowl", name: "Lemon salmon rice bowl", icon: "◒", price: 34, cost: 12, needs: { rice: 2, fish: 1, lemons: 1, greens: 1 } },
    { id: "harvest-stew", name: "Harvest vegetable stew", icon: "◉", price: 25, cost: 8, needs: { potatoes: 2, carrots: 1, beans: 1, herbs: 1 } },
    { id: "chocolate-cake", name: "Little olive chocolate cake", icon: "✿", price: 30, cost: 10, needs: { flour: 2, cocoa: 1, eggs: 1, milk: 1 } },
    { id: "berry-smoothie", name: "Garden berry smoothie", icon: "◔", price: 18, cost: 5, needs: { berries: 2, milk: 1, honey: 1 } },
    { id: "grilled-cheese", name: "Tomato garden grilled cheese", icon: "⌘", price: 20, cost: 6, needs: { bread: 2, cheese: 1, tomatoes: 1 } },
    { id: "harvest-bowl", name: "Olive Street harvest bowl", icon: "✧", price: 26, cost: 8, needs: { rice: 1, beans: 1, greens: 1, avocado: 1 } },
    { id: "apple-crumble", name: "Maple apple oat crumble", icon: "◍", price: 23, cost: 7, needs: { apples: 2, oats: 2, honey: 1 } },
    { id: "garden-omelette", name: "Herb garden omelette", icon: "⌘", price: 21, cost: 6, needs: { eggs: 2, tomatoes: 1, herbs: 1, cheese: 1 } }
  ];

  const ingredients = [
    { id: "tomatoes", name: "Sun-ripe tomatoes", icon: "🍅", price: 18, amount: 5, source: "MEADOWBROOK FARM" },
    { id: "pasta", name: "Fresh pasta", icon: "🍝", price: 21, amount: 5, source: "MARA'S PASTA KITCHEN" },
    { id: "greens", name: "Market garden greens", icon: "🥬", price: 16, amount: 5, source: "THE OLD GLASSHOUSE" },
    { id: "herbs", name: "Fragrant kitchen herbs", icon: "🌿", price: 12, amount: 5, source: "MEADOWBROOK FARM" },
    { id: "bread", name: "Slow-rise sourdough", icon: "🍞", price: 17, amount: 4, source: "MILLER STREET BAKERY" },
    { id: "lemons", name: "Little sunny lemons", icon: "🍋", price: 14, amount: 5, source: "COASTAL GROVE" },
    { id: "rice", name: "Golden valley rice", icon: "🍚", price: 17, amount: 5, source: "RICE & RIVER CO-OP" },
    { id: "mushrooms", name: "Woodland mushrooms", icon: "🍄", price: 19, amount: 5, source: "FERNWOOD FORAGERS" },
    { id: "cheese", name: "Creamery farmhouse cheese", icon: "🧀", price: 20, amount: 5, source: "SUNNYBANK CREAMERY" },
    { id: "flour", name: "Stone-milled flour", icon: "🌾", price: 15, amount: 6, source: "MILLER STREET MILL" },
    { id: "eggs", name: "Happy-hen eggs", icon: "🥚", price: 16, amount: 5, source: "MEADOWBROOK FARM" },
    { id: "milk", name: "Fresh dairy milk", icon: "🥛", price: 14, amount: 5, source: "SUNNYBANK CREAMERY" },
    { id: "berries", name: "Summer-picked berries", icon: "🫐", price: 18, amount: 5, source: "BERRY PATCH LANE" },
    { id: "apples", name: "Orchard crisp apples", icon: "🍎", price: 16, amount: 5, source: "OLD ORCHARD FARM" },
    { id: "sugar", name: "Raw cane sugar", icon: "🍬", price: 13, amount: 5, source: "THE PANTRY CO-OP" },
    { id: "coffee", name: "Small-batch coffee beans", icon: "☕", price: 23, amount: 4, source: "PAPER & STEAM ROASTERS" },
    { id: "honey", name: "Wildflower honey", icon: "🍯", price: 17, amount: 5, source: "BEE KIND APIARY" },
    { id: "fish", name: "Harbor-caught salmon", icon: "🐟", price: 28, amount: 3, source: "TIDELINE FISHMONGER" },
    { id: "potatoes", name: "Little farm potatoes", icon: "🥔", price: 14, amount: 5, source: "MEADOWBROOK FARM" },
    { id: "carrots", name: "Sweet garden carrots", icon: "🥕", price: 13, amount: 5, source: "THE OLD GLASSHOUSE" },
    { id: "beans", name: "Slow-grown butter beans", icon: "🫘", price: 15, amount: 5, source: "RICE & RIVER CO-OP" },
    { id: "cocoa", name: "Fair-trade cocoa", icon: "🍫", price: 21, amount: 4, source: "THE PANTRY CO-OP" },
    { id: "avocado", name: "Ripe grove avocados", icon: "🥑", price: 19, amount: 4, source: "COASTAL GROVE" },
    { id: "oats", name: "Stone-cut oats", icon: "🌾", price: 13, amount: 5, source: "MILLER STREET MILL" }
  ];

  const starterOutfits = [
    { id: "olive", name: "The neighborhood regular", price: 0, icon: "🌿", colors: ["#e6d9c4", "#67836b", "#f3ede0"] },
    { id: "terracotta", name: "Sunday at the flower shop", price: 90, icon: "🌷", colors: ["#e1c4aa", "#bd795e", "#f4e3d3"] },
    { id: "indigo", name: "A little city evening", price: 145, icon: "🌙", colors: ["#d0cfc8", "#536580", "#e7e2d5"] },
    { id: "marigold", name: "Market-day sunshine", price: 180, icon: "☀", colors: ["#e2cb9e", "#c48e44", "#faf1dc"] }
  ];

  const apparelCuts = [
    { id: "cardigan", name: "Soft-knit cardigan", icon: "🧶", colors: ["#eee1ca", "#789078", "#d9c39d"] },
    { id: "overshirt", name: "Weekend overshirt", icon: "🧥", colors: ["#e6dac5", "#9d765b", "#f0e5d1"] },
    { id: "blouse", name: "Market-day blouse", icon: "🌼", colors: ["#f0dfc7", "#ad846e", "#eee1cc"] },
    { id: "jacket", name: "Little city jacket", icon: "🧥", colors: ["#e0d9c9", "#53677b", "#e7e0d2"] },
    { id: "hoodie", name: "Comfy neighborhood hoodie", icon: "☁️", colors: ["#e7dfd1", "#78879b", "#e8dbc4"] },
    { id: "tee", name: "Favorite everyday tee", icon: "👕", colors: ["#eee9df", "#758b69", "#e3d6bc"] },
    { id: "vest", name: "Canvas garden vest", icon: "🌱", colors: ["#e3d1b3", "#9b7856", "#f0e0c3"] },
    { id: "coat", name: "Rainy-day city coat", icon: "🧥", colors: ["#d9d8ce", "#626b64", "#e7d8bd"] },
    { id: "apron", name: "Sunday supper apron", icon: "🍽️", colors: ["#ede5d7", "#a46e55", "#e5d4b8"] },
    { id: "knit", name: "Golden-hour knit", icon: "🧶", colors: ["#f0e0c7", "#bd8a43", "#f0e3ce"] },
    { id: "denim", name: "Olive Street denim", icon: "👖", colors: ["#ded8ca", "#526983", "#e7d9bd"] },
    { id: "tunic", name: "Easy-breezy tunic", icon: "🌷", colors: ["#ebdfce", "#9b7886", "#e9dbc6"] },
    { id: "dress-wrap", name: "Wildflower wrap dress", icon: "🌼", silhouette: "dress", colors: ["#f1e4d1", "#9b7886", "#f3d9ac"] },
    { id: "dress-velvet", name: "Midnight velvet gown", icon: "🌙", silhouette: "gown", colors: ["#d9d4ce", "#443b58", "#d4b878"] },
    { id: "dress-street", name: "Downtown longline dress", icon: "🖤", silhouette: "street-dress", colors: ["#ddd9d2", "#343a3b", "#bb805f"] },
    { id: "dress-gala", name: "Crescent gala dress", icon: "✨", silhouette: "gown", colors: ["#f1e5d4", "#44655f", "#e2c283"] },
    { id: "dress-satin", name: "Satin after-dark dress", icon: "🌹", silhouette: "dress", colors: ["#e8d9d2", "#8d4658", "#e3b78e"] },
    { id: "dress-utility", name: "Utility street dress", icon: "⚡", silhouette: "utility-dress", colors: ["#ddd5c5", "#5a624b", "#d3b16f"] },
    { id: "dress-lace", name: "Gothic garden lace dress", icon: "🖤", silhouette: "dress", colors: ["#ded5c9", "#343139", "#9f7b84"] },
    { id: "dress-celestial", name: "Celestial festival gown", icon: "✦", silhouette: "gown", colors: ["#e9dfd4", "#5b527d", "#d7c58e"] }
  ];

  const clothingPalette = [
    { name: "Olive", color: "#728b68" }, { name: "Terracotta", color: "#bd795e" },
    { name: "Indigo", color: "#536580" }, { name: "Marigold", color: "#c48e44" },
    { name: "Rose", color: "#ae7882" }, { name: "Sage", color: "#899a82" },
    { name: "Plum", color: "#806b88" }, { name: "Sea-glass", color: "#658b88" },
    { name: "Cocoa", color: "#715246" }, { name: "Cloud", color: "#b1b8b2" }
  ];
  const generatedOutfits = apparelCuts.flatMap((cut, cutIndex) => clothingPalette.map((tone, toneIndex) => ({
    id: `look-${cut.id}-${toneIndex}`,
    name: `${tone.name} ${cut.name}`,
    price: 90 + cutIndex * 7 + toneIndex * 3,
    icon: cut.icon,
    colors: [cut.colors[0], tone.color, cut.colors[2]],
    style: cut.id,
    silhouette: cut.silhouette || "top"
  })));
  const outfits = [...starterOutfits, ...generatedOutfits];

  const shoeStyles = [
    { id: "sneaker", name: "Classic sneakers", icon: "👟" },
    { id: "high-top", name: "High-top canvas shoes", icon: "👟" },
    { id: "loafer", name: "Sunday loafers", icon: "👞" },
    { id: "boot", name: "Rainy-day boots", icon: "🥾" },
    { id: "runner", name: "Market-day runners", icon: "👟" },
    { id: "slip-on", name: "Easy slip-ons", icon: "🥿" },
    { id: "sandal", name: "Sunny-day sandals", icon: "🩴" },
    { id: "mary-jane", name: "Little Mary Janes", icon: "👞" },
    { id: "dress-shoe", name: "Evening dress shoes", icon: "👞" },
    { id: "garden-clog", name: "Garden clogs", icon: "🥿" }
  ];
  const shoeCatalog = shoeStyles.flatMap((style) => clothingPalette.slice(0, 8).map((tone, index) => ({
    id: `shoe-${style.id}-${index}`,
    name: `${tone.name} ${style.name}`,
    style: style.id,
    color: tone.color,
    icon: style.icon,
    price: 45 + index * 6
  })));

  const accessoryStyles = [
    ["glasses", "Round-frame glasses", "👓"], ["shades", "Sunday sunglasses", "🕶️"],
    ["headband", "Soft-knit headband", "🎀"], ["cap", "Olive Street cap", "🧢"],
    ["beanie", "Cozy little beanie", "🧶"], ["earrings", "Little gold earrings", "✨"],
    ["necklace", "Garden pendant necklace", "📿"], ["scarf", "Market-day scarf", "🧣"],
    ["bow", "Velvet hair bow", "🎀"], ["flower", "June flower pin", "🌼"],
    ["beret", "Paper & Steam beret", "🧢"], ["headphones", "City-walk headphones", "🎧"],
    ["hairclip", "Golden hair clip", "✨"], ["choker", "Dainty little choker", "📿"],
    ["visor", "Sunny-day visor", "🧢"], ["pearls", "Pearl strand", "📿"],
    ["star-pin", "Olive Street star pin", "⭐"], ["scarf-knot", "Silk neckerchief", "🧣"]
  ];
  const accessoryCatalog = accessoryStyles.flatMap(([style, label, icon]) =>
    clothingPalette.slice(0, 10).map((tone, index) => ({
      id: `accessory-${style}-${index}`,
      name: `${tone.name} ${label}`,
      style,
      color: tone.color,
      icon,
      price: 35 + index * 4
    }))
  );
  const faceShapes = [
    { id: "soft", name: "Soft oval", scale: [0.88, 1.08, 0.88] },
    { id: "round", name: "Round cheeks", scale: [0.94, 1.02, 0.94] },
    { id: "heart", name: "Heart-shaped", scale: [0.9, 1.12, 0.86] },
    { id: "long", name: "Long oval", scale: [0.86, 1.18, 0.88] },
    { id: "square", name: "Soft square", scale: [0.92, 1.04, 0.92] }
  ];
  const hairStyles = [
    { id: "bun", name: "Classic bun" }, { id: "curls", name: "Soft curls" },
    { id: "short", name: "Short crop" }, { id: "bob", name: "City bob" },
    { id: "long", name: "Long and flowing" }, { id: "waves", name: "Loose waves" },
    { id: "braids", name: "Braided style" }, { id: "locs", name: "Locs" },
    { id: "ponytail", name: "High ponytail" }, { id: "fade", name: "Clean fade" }
  ];

  const furniture = [
    { id: "plant", name: "Oversized olive tree", subtitle: "A little bit of the outdoors", icon: "🪴", price: 55 },
    { id: "lamp", name: "Paper-globe floor lamp", subtitle: "Warm light for rainy nights", icon: "🏮", price: 75 },
    { id: "rug", name: "Handwoven terracotta rug", subtitle: "Made by a neighbor down the block", icon: "🧶", price: 110 },
    { id: "books", name: "A shelf full of stories", subtitle: "Every one has been read", icon: "📚", price: 85 },
    { id: "painting", name: "Olive Street at golden hour", subtitle: "Painted by the cafe next door", icon: "🖼️", price: 95 },
    { id: "armchair", name: "Velvet reading armchair", subtitle: "A quiet corner for a long story", icon: "🪑", price: 125 },
    { id: "coffee-table", name: "Oak-and-glass coffee table", subtitle: "Room for tea, books, and friends", icon: "🫖", price: 105 },
    { id: "dining-set", name: "Sunday dinner dining set", subtitle: "Pull up a chair for someone", icon: "🍽️", price: 190 },
    { id: "floor-cushions", name: "Market-day floor cushions", subtitle: "Soft seats in warm woven colors", icon: "🛋️", price: 80 },
    { id: "writing-desk", name: "Little letter-writing desk", subtitle: "For notes to all your neighbors", icon: "✉️", price: 145 },
    { id: "wall-clock", name: "Brass-and-oak wall clock", subtitle: "Time moves gently here", icon: "🕰️", price: 90 },
    { id: "screen", name: "Hand-painted folding screen", subtitle: "A little privacy, a lot of color", icon: "🎨", price: 130 },
    { id: "kitchen-cart", name: "Rolling tea-and-treats cart", subtitle: "A tiny cafe moment at home", icon: "🛒", price: 115 },
    { id: "record-player", name: "Sunday-morning record player", subtitle: "A warm soundtrack for home", icon: "🎵", price: 155 },
    { id: "coat-rack", name: "Olive Street coat stand", subtitle: "Hang up your day by the door", icon: "🧥", price: 75 },
    { id: "hanging-garden", name: "Sunroom hanging garden", subtitle: "Three happy little trailing plants", icon: "🌿", price: 100 },
    { id: "window-seat", name: "Sunny-window reading bench", subtitle: "The best seat in the whole house", icon: "☀️", price: 175 },
    { id: "telescope", name: "Moon-viewing telescope", subtitle: "For clear nights and big dreams", icon: "🔭", price: 165 },
    { id: "aquarium", name: "Little planted aquarium", subtitle: "A peaceful underwater garden", icon: "🐠", price: 185 }
  ];

  const guests = [
    { name: "Maya", face: "M", skin: "#bd8768", hair: "#382d29", shirt: "#b47f72", order: "salad", note: "First visit · loves fresh herbs" },
    { name: "Alex", face: "A", skin: "#e5ba95", hair: "#48372d", shirt: "#7f9a8b", order: "soup", note: "Neighbour · a regular on Fridays" },
    { name: "Jordan", face: "J", skin: "#98705a", hair: "#211e20", shirt: "#75869f", order: "pasta", note: "New in town · curious eater" },
    { name: "Riley", face: "R", skin: "#d9a980", hair: "#6d472f", shirt: "#ca9468", order: "toast", note: "Walked over from the flower shop" },
    { name: "Sam", face: "S", skin: "#ac8068", hair: "#332c2c", shirt: "#a48aa4", order: "lemonade", note: "Has a favourite sunny window" },
    { name: "Avery", face: "A", skin: "#d6ab8a", hair: "#46342c", shirt: "#7f8eab", order: "soup", note: "Brought a friend along today" }
  ];

  function freshGame() {
    const starterShoes = shoeCatalog[0].id;
    return {
      name: "New Owner",
      outfit: "olive",
      skinTone: 2,
      faceShape: "soft",
      hairStyle: "bun",
      hairColor: "#41342d",
      shoe: starterShoes,
      accessory: "none",
      day: 1,
      cash: 1240,
      reputation: 4,
      mealsServed: 0,
      guestsToday: 0,
      stock: Object.fromEntries(ingredients.map((item) => [item.id, item.amount + 4])),
      recipePrice: Object.fromEntries(recipes.map((recipe) => [recipe.id, "fair"])),
      ownedOutfits: ["olive"],
      ownedShoes: [starterShoes],
      ownedAccessories: ["none"],
      homeItems: [],
      visitedPlaces: [],
      marketTab: "ingredients",
      firstVisit: true
    };
  }

  const saveKey = "little-olive-world-v2";
  let state = freshGame();
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    if (saved && typeof saved.cash === "number" && saved.stock) {
      state = { ...freshGame(), ...saved, stock: { ...freshGame().stock, ...saved.stock } };
    }
  } catch (error) {
    console.warn("Saved game could not be loaded. Starting a new story.", error);
  }
  function save() {
    try {
      localStorage.setItem(saveKey, JSON.stringify(state));
    } catch (error) {
      console.error("Could not save your game.", error);
      toast("Your browser couldn't save just now. Check its storage settings.");
    }
  }

  const renderer = new THREE.WebGLRenderer({
    canvas: $("world"),
    antialias: !window.matchMedia("(max-width: 720px)").matches,
    alpha: false,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#b5c9c4");
  scene.fog = new THREE.FogExp2("#bbc9bf", 0.012);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 140);
  const rendererClock = new THREE.Clock();
  const hemi = new THREE.HemisphereLight("#e7f0e2", "#847259", 0.88);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#ffe5bd", 1.95);
  sun.position.set(-9, 17, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 55;
  sun.shadow.camera.left = -23;
  sun.shadow.camera.right = 23;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  sun.shadow.bias = -0.00028;
  sun.shadow.normalBias = 0.022;
  scene.add(sun);
  const fillLight = new THREE.DirectionalLight("#d8e6e2", 0.32);
  fillLight.position.set(13, 8, -8);
  scene.add(fillLight);

  const world = {
    groups: {},
    players: {},
    player: null,
    cameraTarget: new THREE.Vector3(),
    cameraLook: new THREE.Vector3(),
    cameraYaw: 0.42,
    cameraYawByScreen: {},
    pointerLook: false,
    previousPointer: null,
    keys: new Set(),
    mobileStick: new THREE.Vector2(),
    npcActors: [],
    visualGuests: [],
    moveTarget: null,
    moveLabel: "",
    routeLine: null,
    routeMarker: null,
    destinationPlace: null,
    nearbyPlace: null,
    running: false,
    cookUntil: 0,
    steam: [],
    roomDecor: [],
    raycaster: new THREE.Raycaster(),
    pointer: new THREE.Vector2(),
    clickTargets: [],
    cityDoors: {}
  };

  const materials = {};
  function mat(name, color, roughness = 0.76, extra = {}) {
    const key = `${name}-${color}`;
    if (!materials[key]) {
      materials[key] = new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    }
    return materials[key];
  }

  function makeCanvasTexture(paint, width = 512, height = 512, repeatsX = 1, repeatsY = 1) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    paint(ctx, width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatsX, repeatsY);
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    texture.needsUpdate = true;
    return texture;
  }

  function createWoodTexture() {
    return makeCanvasTexture((ctx, w, h) => {
      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      gradient.addColorStop(0, "#bd9062");
      gradient.addColorStop(0.47, "#c89c6d");
      gradient.addColorStop(1, "#9d704b");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 80; i++) {
        ctx.strokeStyle = i % 4 === 0 ? "#714d3140" : "#f2dbac20";
        ctx.lineWidth = i % 8 === 0 ? 2 : 1;
        const y = Math.random() * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x < w; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.035 + i) * 2.4);
        ctx.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const y = i * h / 12;
        ctx.fillStyle = "#573e2936";
        ctx.fillRect(0, y, w, 2);
        ctx.fillStyle = "#f3d9ae27";
        ctx.fillRect(0, y + 3, w, 2);
      }
    }, 512, 512, 2, 1);
  }

  function createPlasterTexture() {
    return makeCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = "#ddd0b6";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 5800; i++) {
        const shade = Math.random() > 0.5 ? 255 : 92;
        const alpha = random(0.012, 0.09);
        ctx.fillStyle = `rgba(${shade},${shade},${shade},${alpha})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, random(1, 4), random(1, 4));
      }
      ctx.strokeStyle = "#917b5d17";
      ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 84) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y + random(-2, 2));
        ctx.stroke();
      }
    }, 512, 512, 2, 2);
  }

  function createTileTexture() {
    return makeCanvasTexture((ctx, w, h) => {
      ctx.fillStyle = "#ede6d7";
      ctx.fillRect(0, 0, w, h);
      const size = 64;
      for (let y = 0; y < h; y += size) {
        for (let x = 0; x < w; x += size) {
          ctx.fillStyle = `hsl(${random(34, 43)} ${random(22, 38)}% ${random(85, 94)}%)`;
          ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
          ctx.fillStyle = "#ae987732";
          ctx.fillRect(x, y, size, 2);
          ctx.fillRect(x, y, 2, size);
        }
      }
      ctx.fillStyle = "#cad1bc";
      ctx.fillRect(3, 3, 7, 7);
    }, 512, 512, 4, 3);
  }

  const plasterMap = createPlasterTexture();
  const woodMap = createWoodTexture();
  const tileMap = createTileTexture();

  function standard(color, roughness = 0.72, options = {}) {
    return new THREE.MeshStandardMaterial({
      color, roughness, ...options
    });
  }
  const oak = standard("#a7774f", 0.53, { map: woodMap });
  const oakLight = standard("#c39365", 0.54, { map: woodMap });
  const plaster = standard("#d9ceb7", 0.94, { map: plasterMap });
  const sageWall = standard("#728871", 0.9, { map: plasterMap });
  const ivory = standard("#eee5d3", 0.76, { map: plasterMap });
  const tile = standard("#e9e4d7", 0.37, { map: tileMap });
  const darkMetal = standard("#39413a", 0.34, { metalness: 0.68 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: "#c5e0dc", roughness: 0.12, metalness: 0, transparent: true, opacity: 0.31,
    transmission: 0.23, thickness: 0.2
  });

  function addMesh(parent, geometry, material, position, options = {}) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0], position[1], position[2]);
    mesh.castShadow = options.castShadow !== false;
    mesh.receiveShadow = options.receiveShadow !== false;
    if (options.scale) mesh.scale.set(options.scale[0], options.scale[1], options.scale[2]);
    if (options.rotation) mesh.rotation.set(options.rotation[0], options.rotation[1], options.rotation[2]);
    if (options.name) mesh.name = options.name;
    if (options.userData) Object.assign(mesh.userData, options.userData);
    parent.add(mesh);
    return mesh;
  }

  function box(parent, width, height, depth, material, position, options = {}) {
    return addMesh(parent, new THREE.BoxGeometry(width, height, depth), material, position, options);
  }

  function cylinder(parent, radiusTop, radiusBottom, height, material, position, segments = 20, options = {}) {
    return addMesh(parent, new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material, position, options);
  }

  function sphere(parent, radius, material, position, scale = [1, 1, 1], segments = 18) {
    return addMesh(parent, new THREE.SphereGeometry(radius, segments, Math.ceil(segments * 0.75)), material, position, { scale });
  }

  function capsule(parent, radius, length, material, position) {
    return addMesh(parent, new THREE.CapsuleGeometry(radius, length, 4, 12), material, position);
  }

  function line(parent, points, material, radius = 0.018) {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    return addMesh(parent, new THREE.TubeGeometry(curve, Math.max(12, points.length * 5), radius, 6, false), material, [0, 0, 0]);
  }

  function addShadow(parent, x, z, width = 1.1, depth = 0.55) {
    const texture = makeCanvasTexture((ctx, w, h) => {
      const gradient = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.49);
      gradient.addColorStop(0, "rgba(35,34,27,.42)");
      gradient.addColorStop(0.42, "rgba(38,35,27,.21)");
      gradient.addColorStop(1, "rgba(38,35,27,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    }, 128, 128);
    const shadowMaterial = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), shadowMaterial);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, 0.014, z);
    parent.add(shadow);
    return shadow;
  }

  function createTextTexture(text, options = {}) {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = options.background || "#233b30";
    const radius = 28;
    ctx.beginPath();
    ctx.roundRect(16, 16, 736, 224, radius);
    ctx.fill();
    ctx.strokeStyle = "#efd2a28f";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.font = `700 ${options.size || 74}px "DM Sans", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = options.color || "#f4e8d0";
    ctx.fillText(text, 384, 128, 690);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function sign(parent, text, position, width, height, rotation = [0, 0, 0], options = {}) {
    const texture = createTextTexture(text, options);
    const material = new THREE.MeshStandardMaterial({
      map: texture, roughness: 0.56, emissive: options.emissive ? "#d29e62" : "#000000",
      emissiveMap: options.emissive ? texture : null, emissiveIntensity: options.emissive ? 0.24 : 0
    });
    return addMesh(parent, new THREE.PlaneGeometry(width, height), material, position, { rotation, castShadow: false });
  }

  function addPotPlant(parent, x, y, z, scale = 1, potColor = "#b87957") {
    const pot = new THREE.Group();
    pot.position.set(x, y, z);
    pot.scale.setScalar(scale);
    parent.add(pot);
    cylinder(pot, 0.24, 0.16, 0.34, standard(potColor, 0.76), [0, 0.17, 0], 24);
    cylinder(pot, 0.25, 0.25, 0.07, standard("#bf8964", 0.6), [0, 0.33, 0], 24);
    cylinder(pot, 0.2, 0.19, 0.025, standard("#463d2c", 1), [0, 0.37, 0], 18);
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI * 2 / 8;
      const direction = new THREE.Vector3(Math.cos(angle), random(0.65, 1.1), Math.sin(angle));
      const leaf = sphere(pot, 0.15, standard(["#577750", "#718c60", "#88956b"][i % 3], 0.82), [
        direction.x * random(0.12, 0.3),
        0.43 + random(0.15, 0.38),
        direction.z * random(0.12, 0.3)
      ], [0.72, 1.9, 0.45], 12);
      leaf.rotation.z = -direction.x * 0.7;
      leaf.rotation.x = direction.z * 0.65;
    }
    sphere(pot, 0.17, standard("#687e56", 0.82), [0, 0.77, 0], [1.1, 1.4, 0.9], 12);
    return pot;
  }

  function addWindow(parent, x, y, z, width, height, facing = "front", lit = false) {
    const frame = standard("#ebe2ce", 0.55);
    const pane = lit ? standard("#d7b47c", 0.24, { emissive: "#c78b4b", emissiveIntensity: 0.2 }) : glass;
    const sign = new THREE.Group();
    sign.position.set(x, y, z);
    if (facing === "front") {
      box(sign, width + 0.14, height + 0.14, 0.13, standard("#66513b", 0.68), [0, 0, 0]);
      box(sign, width, height, 0.1, pane, [0, 0, 0.075], { castShadow: false });
      box(sign, 0.065, height, 0.18, frame, [0, 0, 0.1]);
      box(sign, width, 0.06, 0.18, frame, [0, 0, 0.1]);
      box(sign, width + 0.22, 0.11, 0.26, ivory, [0, -height / 2 - 0.09, 0.07]);
      box(sign, width + 0.28, 0.12, 0.32, standard("#82634b", 0.58), [0, height / 2 + 0.06, 0.08]);
    } else {
      box(sign, 0.12, height + 0.14, width + 0.14, standard("#66513b", 0.68), [0, 0, 0]);
      box(sign, 0.1, height, width, pane, [0.075, 0, 0], { castShadow: false });
      box(sign, 0.18, height, 0.06, frame, [0.1, 0, 0]);
      box(sign, 0.18, 0.06, width, frame, [0.1, 0, 0]);
      box(sign, 0.26, 0.11, width + 0.22, ivory, [0.07, -height / 2 - 0.09, 0]);
      box(sign, 0.32, 0.12, width + 0.28, standard("#82634b", 0.58), [0.08, height / 2 + 0.06, 0]);
    }
    parent.add(sign);
    return sign;
  }

  function addFacade(parent, x, z, width, depth, floors, palette, displayName, shopLabel, roofShape = "flat") {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    parent.add(group);
    const floorHeight = 1.92;
    const totalHeight = floors * floorHeight + 0.5;
    const faceMaterial = standard(palette.wall, 0.94, { map: plasterMap });
    const trimMaterial = standard(palette.trim, 0.7);
    const shadowMaterial = standard(palette.shadow, 0.78);

    box(group, width, totalHeight, depth, faceMaterial, [0, totalHeight / 2, 0]);
    box(group, width + 0.22, 0.24, depth + 0.18, trimMaterial, [0, totalHeight + 0.1, 0]);
    box(group, width + 0.12, 0.16, depth + 0.1, shadowMaterial, [0, 0.12, depth * 0.025]);

    for (let floor = 0; floor < floors; floor++) {
      const y = 0.75 + floor * floorHeight;
      const columns = Math.max(2, Math.floor(width / 1.23));
      const gap = width / (columns + 0.6);
      for (let index = 0; index < columns; index++) {
        const wx = -width / 2 + gap * (index + 0.8);
        const isLit = (index + floor + Math.floor(x * 2)) % 5 === 1;
        addWindow(group, wx, y, depth / 2 + 0.06, Math.min(0.56, gap * 0.49), floor === 0 && floors > 1 ? 0.7 : 0.86, "front", isLit);
        if (floors > 1 && (index + floor) % 2 === 0) {
          box(group, Math.min(0.68, gap * 0.56), 0.04, 0.39, trimMaterial, [wx, y - 0.48, depth / 2 + 0.17]);
          box(group, 0.04, 0.29, 0.35, shadowMaterial, [wx, y - 0.32, depth / 2 + 0.21]);
        }
      }
    }

    box(group, width + 0.3, 0.17, depth + 0.25, trimMaterial, [0, 0.38, depth * 0.03]);
    for (let index = 0; index < Math.ceil(width / 1.65); index++) {
      const ox = -width / 2 + 0.82 + index * 1.65;
      box(group, 0.1, totalHeight - 0.6, 0.1, trimMaterial, [ox, totalHeight / 2, depth / 2 + 0.05]);
    }

    const doorX = Math.min(width * 0.26, 1.2);
    box(group, 1.25, 2.27, 0.13, standard("#4e493a", 0.55), [doorX, 1.17, depth / 2 + 0.08]);
    box(group, 1.02, 2.06, 0.1, standard(palette.door, 0.58), [doorX, 1.08, depth / 2 + 0.16]);
    box(group, 0.045, 2.1, 0.08, standard("#d7bc90", 0.44, { metalness: 0.2 }), [doorX - 0.35, 1.12, depth / 2 + 0.22]);
    sphere(group, 0.047, standard("#d7b56f", 0.26, { metalness: 0.58 }), [doorX + 0.35, 1.05, depth / 2 + 0.25], [1, 1, 0.55], 12);
    addWindow(group, -width * 0.25, 1.42, depth / 2 + 0.05, width * 0.25, 1.3, "front", true);
    addWindow(group, width * 0.36, 1.42, depth / 2 + 0.05, width * 0.21, 1.3, "front", false);

    const awning = new THREE.Group();
    awning.position.set(0, 2.8, depth / 2 + 0.05);
    group.add(awning);
    box(awning, width + 0.45, 0.13, 0.78, standard("#758267", 0.82), [0, 0.13, 0.34]);
    const stripes = Math.max(5, Math.floor(width / 0.78));
    for (let index = 0; index < stripes; index++) {
      const stripeWidth = (width + 0.45) / stripes;
      const stripeX = -(width + 0.45) / 2 + (index + 0.5) * stripeWidth;
      box(awning, stripeWidth * 0.48, 0.02, 0.68, standard(index % 2 === 0 ? "#f3e7d2" : palette.awning, 0.84), [stripeX, 0.2, 0.38]);
    }
    sign(group, shopLabel, [0, 3.48, depth / 2 + 0.08], Math.min(width * 0.82, 4.65), 0.4, [0, 0, 0], {
      background: palette.sign,
      size: shopLabel.length > 14 ? 46 : 58,
      emissive: false
    });

    if (roofShape === "terrace") {
      box(group, width + 0.15, 0.12, depth + 0.1, standard("#aa9678", 0.8), [0, totalHeight + 0.22, 0]);
      box(group, 0.08, 0.55, depth, trimMaterial, [-width / 2 + 0.08, totalHeight + 0.48, 0]);
      box(group, 0.08, 0.55, depth, trimMaterial, [width / 2 - 0.08, totalHeight + 0.48, 0]);
      box(group, width, 0.55, 0.08, trimMaterial, [0, totalHeight + 0.48, -depth / 2 + 0.08]);
      for (let planter = 0; planter < 3; planter++) {
        addPotPlant(group, -width / 3 + planter * width / 3, totalHeight + 0.3, -depth / 4, 0.78);
      }
    } else if (roofShape === "gable") {
      const roof = addMesh(group, new THREE.ConeGeometry(width * 0.67, 1.5, 4), standard(palette.roof, 0.9), [
        0, totalHeight + 0.72, 0
      ], { rotation: [0, Math.PI / 4, 0] });
      roof.scale.z = depth / width * 0.82;
    } else {
      for (let chimney = 0; chimney < 2; chimney++) {
        const side = chimney === 0 ? -1 : 1;
        box(group, 0.44, 0.58 + chimney * 0.16, 0.44, standard("#98775d", 0.82), [
          side * width * 0.32, totalHeight + 0.32, side * depth * 0.19
        ]);
        box(group, 0.54, 0.11, 0.54, trimMaterial, [
          side * width * 0.32, totalHeight + 0.66 + chimney * 0.16, side * depth * 0.19
        ]);
      }
    }
    addShadow(parent, x, z + depth * 0.53, width * 1.16, depth * 0.82);
    return group;
  }

  function makeAvatar(parent, options = {}) {
    const root = new THREE.Group();
    root.position.set(options.x || 0, options.y || 0, options.z || 0);
    root.rotation.y = options.rotation || 0;
    root.scale.setScalar(options.scale || 1);
    parent.add(root);

    const skin = standard(options.skin || "#d4a681", 0.7);
    const hair = standard(options.hair || "#3c302b", 0.82);
    const shirt = standard(options.shirt || "#718a70", 0.77);
    const apron = standard(options.apron || "#efe3ce", 0.81);
    const trousers = standard(options.trousers || "#50564c", 0.82);
    const shoes = standard(options.shoes || "#443b32", 0.49);
    const eye = standard("#282320", 0.31);
    const lips = standard("#9c6352", 0.55);
    const shape = faceShapes.find((item) => item.id === options.faceShape) || faceShapes[0];
    const accessory = options.accessory && options.accessory.style !== "none" ? options.accessory : null;
    const avatar = new THREE.Group();
    root.add(avatar);

    const pelvis = new THREE.Group();
    pelvis.position.y = 0.92;
    avatar.add(pelvis);
    sphere(pelvis, 0.31, trousers, [0, 0.01, 0], [1.18, 0.84, 0.79], 20);
    const torso = new THREE.Group();
    torso.position.y = 0.2;
    pelvis.add(torso);
    sphere(torso, 0.37, shirt, [0, 0.35, 0], [0.92, 1.38, 0.76], 24);
    sphere(torso, 0.33, apron, [0, 0.31, 0.28], [0.74, 1.07, 0.16], 20);
    if (["cardigan", "overshirt", "jacket", "coat", "vest", "denim"].includes(options.clothingStyle)) {
      for (const side of [-1, 1]) {
        box(torso, 0.2, 0.72, 0.08, apron, [side * 0.14, 0.42, 0.405], {
          rotation: [0, side * -0.13, side * -0.12]
        });
      }
      for (let button = 0; button < 3; button++) {
        sphere(torso, 0.023, standard(options.trim || "#e5d2ad", 0.42), [0, 0.57 - button * 0.2, 0.454], [1, 1, 0.35], 8);
      }
    } else if (options.clothingStyle === "hoodie") {
      sphere(torso, 0.23, apron, [0, 0.89, -0.06], [1.05, 0.65, 0.72], 14);
    }
    const pocket = box(torso, 0.25, 0.17, 0.035, standard(options.pocket || "#c69d69", 0.88), [0, 0.12, 0.31]);
    box(torso, 0.038, 0.23, 0.04, standard("#f2e7d6", 0.88), [-0.12, 0.11, 0.331]);

    const neck = new THREE.Group();
    neck.position.y = 0.93;
    torso.add(neck);
    cylinder(neck, 0.105, 0.12, 0.22, skin, [0, 0.02, 0], 16);
    sphere(neck, 0.25, skin, [0, 0.28, 0.025], shape.scale, 24);
    sphere(neck, 0.253, hair, [0, 0.39, -0.047], [0.98, 0.7, 0.96], 22);
    const sideHairLength = ["long", "braids", "locs", "waves"].includes(options.hairStyle) ? 1.9 : 1.36;
    sphere(neck, 0.115, hair, [-0.175, 0.22, -0.012], [0.55, sideHairLength, 0.72], 14);
    sphere(neck, 0.115, hair, [0.175, 0.22, -0.012], [0.55, sideHairLength, 0.72], 14);

    for (const side of [-1, 1]) {
      const eyeWhite = standard("#fff8ec", 0.39);
      sphere(neck, 0.038, eyeWhite, [side * 0.083, 0.295, 0.218], [0.92, 0.75, 0.53], 12);
      sphere(neck, options.eyeStyle === "bright" ? 0.026 : 0.023, eye, [side * 0.083, 0.295, 0.238], [0.9, 1, 0.62], 12);
      sphere(neck, 0.014, eyeWhite, [side * 0.083 - 0.006, 0.306, 0.247], [0.75, 0.75, 0.5], 8);
      sphere(neck, 0.018, hair, [side * 0.084, 0.346, 0.216], [1.48, 0.48, 0.57], 10);
      sphere(neck, 0.047, skin, [side * 0.224, 0.215, 0.006], [0.58, 0.82, 0.62], 12);
    }
    sphere(neck, 0.035, skin, [0, 0.227, 0.239], [0.75, 0.8, 0.55], 12);
    line(neck, [[-0.048, 0.17, 0.235], [0, 0.155, 0.253], [0.048, 0.17, 0.235]], lips, 0.009);

    if (options.chefHat) {
      sphere(neck, 0.22, ivory, [0, 0.51, 0], [1, 0.36, 0.9], 16);
      cylinder(neck, 0.185, 0.15, 0.16, ivory, [0, 0.54, 0], 16);
      for (let puff = 0; puff < 4; puff++) {
        sphere(neck, 0.089, ivory, [-0.125 + puff * 0.084, 0.61 + Math.sin(puff) * 0.02, 0], [1.04, 1, 1], 12);
      }
      box(neck, 0.33, 0.035, 0.3, standard("#e4d9c7", 0.74), [0, 0.485, 0.015]);
    } else if (options.hairStyle === "bun") {
      sphere(neck, 0.125, hair, [0, 0.53, -0.15], [1, 1, 0.94], 14);
    } else if (options.hairStyle === "curls") {
      for (let curl = 0; curl < 7; curl++) {
        const theta = -Math.PI * 0.94 + curl * Math.PI * 1.88 / 6;
        sphere(neck, 0.075, hair, [Math.cos(theta) * 0.184, 0.397 + Math.sin(theta) * 0.11, Math.sin(theta) * 0.12 - 0.02], [1, 1, 0.88], 10);
      }
    } else if (options.hairStyle === "short") {
      sphere(neck, 0.12, hair, [0, 0.476, -0.116], [1, 0.56, 1], 14);
    } else if (options.hairStyle === "bob") {
      sphere(neck, 0.11, hair, [-0.19, 0.02, -0.015], [0.72, 1.85, 0.82], 14);
      sphere(neck, 0.11, hair, [0.19, 0.02, -0.015], [0.72, 1.85, 0.82], 14);
    } else if (options.hairStyle === "long" || options.hairStyle === "waves") {
      sphere(neck, 0.19, hair, [0, 0.03, -0.12], [1.22, 2.45, 0.78], 16);
      if (options.hairStyle === "waves") {
        for (const side of [-1, 1]) {
          for (let curl = 0; curl < 3; curl++) {
            sphere(neck, 0.065, hair, [side * (0.18 + curl * 0.025), -0.04 - curl * 0.11, -0.005], [1, 1.2, 0.92], 10);
          }
        }
      }
    } else if (options.hairStyle === "braids" || options.hairStyle === "locs") {
      for (const side of [-1, 1]) {
        for (let strand = 0; strand < 4; strand++) {
          const strandX = side * (0.12 + (strand % 2) * 0.07);
          const strandZ = -0.04 - Math.floor(strand / 2) * 0.04;
          capsule(neck, 0.038, 0.2, hair, [strandX, -0.06 - strand * 0.08, strandZ]);
          sphere(neck, 0.042, hair, [strandX, -0.19 - strand * 0.08, strandZ], [1, 1.15, 1], 8);
        }
      }
    } else if (options.hairStyle === "ponytail") {
      sphere(neck, 0.11, hair, [0, 0.52, -0.15], [1, 1, 0.94], 14);
      capsule(neck, 0.07, 0.3, hair, [0, 0.14, -0.23]);
    } else if (options.hairStyle === "fade") {
      sphere(neck, 0.12, hair, [0, 0.47, -0.11], [1, 0.48, 1], 14);
    }

    if (accessory) {
      const accessoryMaterial = standard(accessory.color, 0.35, { metalness: 0.18 });
      const style = accessory.style;
      if (["glasses", "shades"].includes(style)) {
        for (const side of [-1, 1]) {
          addMesh(neck, new THREE.TorusGeometry(style === "shades" ? 0.064 : 0.055, 0.009, 6, 18), accessoryMaterial, [side * 0.083, 0.295, 0.249]);
          if (style === "shades") sphere(neck, 0.05, standard(accessory.color, 0.2, { transparent: true, opacity: 0.78 }), [side * 0.083, 0.295, 0.242], [1, 0.72, 0.17], 12);
        }
        line(neck, [[-0.025, 0.295, 0.25], [0, 0.3, 0.253], [0.025, 0.295, 0.25]], accessoryMaterial, 0.009);
      } else if (["headband", "cap", "beanie", "bow", "flower", "beret", "hairclip", "visor", "star-pin"].includes(style)) {
        const headAccessory = style === "flower"
          ? sphere(neck, 0.1, accessoryMaterial, [0.17, 0.48, 0.08], [1, 0.8, 0.52], 12)
          : sphere(neck, style === "cap" || style === "beanie" || style === "beret" ? 0.19 : 0.1, accessoryMaterial,
            [style === "bow" ? 0.17 : 0, style === "headband" || style === "visor" ? 0.43 : 0.52, -0.005],
            style === "cap" || style === "beanie" || style === "beret" ? [1.05, 0.46, 1] : [1, 0.52, 0.55], 14);
        if (style === "cap" || style === "visor") box(neck, 0.3, 0.045, 0.24, accessoryMaterial, [0, 0.47, 0.13]);
        if (style === "bow") {
          sphere(neck, 0.075, accessoryMaterial, [0.12, 0.51, 0.06], [1.1, 0.72, 0.35], 10);
          sphere(neck, 0.075, accessoryMaterial, [0.22, 0.51, 0.06], [1.1, 0.72, 0.35], 10);
        }
        headAccessory.userData.cosmetic = true;
      } else if (["earrings", "necklace", "choker", "pearls", "scarf", "scarf-knot", "headphones"].includes(style)) {
        if (style === "earrings") {
          for (const side of [-1, 1]) sphere(neck, 0.035, accessoryMaterial, [side * 0.23, 0.11, 0.08], [1, 1.25, 0.8], 10);
        } else if (style === "necklace" || style === "choker" || style === "pearls") {
          addMesh(neck, new THREE.TorusGeometry(style === "choker" ? 0.16 : 0.19, 0.018, 6, 20), accessoryMaterial, [0, 0.02, 0.055], { rotation: [Math.PI / 2, 0, 0] });
          if (style === "necklace") sphere(neck, 0.035, accessoryMaterial, [0, -0.13, 0.2], [1, 1, 0.6], 8);
        } else if (style === "headphones") {
          addMesh(neck, new THREE.TorusGeometry(0.24, 0.024, 6, 18, Math.PI), accessoryMaterial, [0, 0.29, -0.02]);
          for (const side of [-1, 1]) sphere(neck, 0.07, accessoryMaterial, [side * 0.22, 0.22, 0], [0.75, 1.25, 0.6], 10);
        } else {
          box(neck, 0.42, 0.11, 0.12, accessoryMaterial, [0, -0.02, 0.25]);
          sphere(neck, 0.085, accessoryMaterial, [0.12, -0.04, 0.32], [1, 0.78, 0.8], 10);
        }
      } else {
        sphere(torso, 0.075, accessoryMaterial, [0.22, 0.56, 0.4], [1, 1, 0.35], 10);
      }
    }

    const arms = [];
    for (const side of [-1, 1]) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.31, 0.75, 0);
      torso.add(shoulder);
      capsule(shoulder, 0.108, 0.36, shirt, [side * 0.035, -0.2, 0.01]);
      const elbow = new THREE.Group();
      elbow.position.set(side * 0.075, -0.4, 0.005);
      shoulder.add(elbow);
      sphere(elbow, 0.095, shirt, [0, 0.01, 0], [0.94, 1.12, 0.94], 12);
      capsule(elbow, 0.08, 0.29, skin, [side * 0.02, -0.18, 0.016]);
      sphere(elbow, 0.086, skin, [side * 0.022, -0.36, 0.025], [0.92, 0.82, 0.95], 12);
      arms.push({ shoulder, elbow, side });
    }

    const legs = [];
    for (const side of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.14, -0.14, 0);
      pelvis.add(hip);
      capsule(hip, 0.14, 0.35, trousers, [0, -0.22, 0]);
      const knee = new THREE.Group();
      knee.position.set(0, -0.41, 0.015);
      hip.add(knee);
      sphere(knee, 0.12, trousers, [0, 0, 0], [1.02, 0.99, 1], 12);
      capsule(knee, 0.105, 0.36, trousers, [0, -0.21, 0]);
      const shoe = new THREE.Group();
      shoe.position.set(0, -0.48, 0.045);
      knee.add(shoe);
      const shoeStyle = options.shoeStyle || "sneaker";
      const toeScale = shoeStyle === "boot" || shoeStyle === "high-top" ? 1.18 : shoeStyle === "sandal" ? 0.72 : 1;
      sphere(shoe, 0.14, shoes, [0, -0.015, 0.075], [0.88, 0.56, 1.42 * toeScale], 14);
      if (shoeStyle === "boot" || shoeStyle === "high-top") {
        cylinder(shoe, 0.082, 0.088, shoeStyle === "boot" ? 0.19 : 0.13, shoes, [0, 0.075, 0], 10);
      }
      legs.push({ hip, knee, side });
    }

    return { root, avatar, pelvis, torso, arms, legs, nameTag: options.name || "" };
  }

  const skinPalette = ["#f1cbb0", "#dfb18f", "#bf8b6a", "#94664f", "#704b3d"];
  const bodyPalette = ["#728b78", "#bf836a", "#7288a0", "#aa8860", "#8d7893", "#899a82"];
  const hairPalette = ["#302923", "#48362b", "#775035", "#25242b", "#9d7050", "#bcb2a1"];
  const outfitById = (id) => outfits.find((outfit) => outfit.id === id) || outfits[0];
  const shoeById = (id) => shoeCatalog.find((shoe) => shoe.id === id) || shoeCatalog[0];
  const accessoryById = (id) => accessoryCatalog.find((item) => item.id === id) || null;
  function makePlayer(parent, position = [0, 0, 0]) {
    const screenName = Object.keys(world.groups).find((key) => world.groups[key] === parent);
    const outfit = outfitById(state.outfit);
    const player = makeAvatar(parent, {
      name: state.name,
      x: position[0],
      y: position[1],
      z: position[2],
      skin: skinPalette[state.skinTone] || skinPalette[2],
      hair: state.hairColor || "#41342d",
      shirt: outfit.colors[0],
      apron: outfit.colors[1],
      pocket: outfit.colors[2],
      clothingStyle: outfit.style,
      trim: outfit.colors[2],
      shoes: shoeById(state.shoe).color,
      shoeStyle: shoeById(state.shoe).style,
      hairStyle: state.hairStyle || "bun",
      faceShape: state.faceShape || "soft",
      accessory: accessoryById(state.accessory)
    });
    world.player = player;
    if (screenName) {
      world.players[screenName] = player;
      const initialYaw = { city: 0.42, restaurant: 0.24, market: 0.2, home: 0.26, profile: 0 }[screenName] || 0;
      world.cameraYawByScreen[screenName] = initialYaw;
      player.root.rotation.y = Math.PI + initialYaw;
    }
    addShadow(parent, position[0], position[2], 1.0, 0.52);
    return player;
  }

  function activeAvatarGroup(actor) { return actor.avatar; }

  function addAvatarName(parent, actor, name, color = "#f5ead5") {
    const texture = makeCanvasTexture((ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#1b2b22dd";
      ctx.beginPath();
      ctx.roundRect(14, 16, w - 28, h - 32, 22);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '700 31px "DM Sans", sans-serif';
      ctx.fillText(name, w / 2, h / 2, w - 45);
    }, 512, 96);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
    label.position.set(0, 2.32, 0);
    label.scale.set(name.length > 10 ? 1.45 : 1.0, 0.28, 1);
    actor.root.add(label);
    return label;
  }

  function addTree(parent, x, z, scale = 1, variant = 0) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    parent.add(tree);
    cylinder(tree, 0.17, 0.27, 2.0, standard("#765642", 0.94), [0, 0.99, 0], 10);
    const tones = ["#617f5d", "#76916a", "#829676", "#526f56"];
    for (let index = 0; index < 12; index++) {
      const angle = (index * 2.399 + variant) % (Math.PI * 2);
      const radius = index < 6 ? 0.55 : 0.91;
      const y = index < 6 ? 2.15 + random(-0.15, 0.45) : 2.78 + random(-0.3, 0.58);
      sphere(tree, random(0.55, 0.86), standard(tones[(index + variant) % tones.length], 0.93), [
        Math.cos(angle) * radius, y, Math.sin(angle) * radius
      ], [1.05, random(0.78, 1.12), 0.98], 14);
    }
    return tree;
  }

  function addStreetLamp(parent, x, z, rotation = 0) {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0, z);
    lamp.rotation.y = rotation;
    parent.add(lamp);
    const iron = standard("#404a42", 0.38, { metalness: 0.48 });
    cylinder(lamp, 0.16, 0.19, 0.12, iron, [0, 0.08, 0], 12);
    cylinder(lamp, 0.065, 0.085, 4.0, iron, [0, 2.05, 0], 12);
    for (let index = 0; index < 4; index++) {
      const angle = index * Math.PI / 2;
      sphere(lamp, 0.065, standard("#87917e", 0.38, { metalness: 0.48 }), [
        Math.cos(angle) * 0.13, 2.95, Math.sin(angle) * 0.13
      ], [1, 2.0, 1], 8);
    }
    box(lamp, 0.16, 0.05, 0.16, standard("#677264", 0.46), [0, 3.04, 0]);
    cylinder(lamp, 0.05, 0.05, 0.49, iron, [0, 3.33, 0], 8);
    const glow = new THREE.PointLight("#ffe1a5", 0.52, 5, 2);
    glow.position.set(0, 3.49, 0);
    lamp.add(glow);
    const lantern = new THREE.Group();
    lantern.position.set(0, 3.42, 0);
    lamp.add(lantern);
    const luminous = standard("#ffdf9a", 0.18, { emissive: "#ffd27c", emissiveIntensity: 1.55 });
    cylinder(lantern, 0.25, 0.25, 0.055, iron, [0, 0.22, 0], 6);
    const glassBody = box(lantern, 0.31, 0.46, 0.31, luminous, [0, -0.015, 0], { castShadow: false });
    glassBody.material.transparent = true;
    glassBody.material.opacity = 0.66;
    cylinder(lantern, 0.24, 0.24, 0.055, iron, [0, -0.26, 0], 6);
    box(lantern, 0.32, 0.035, 0.035, iron, [0, 0, -0.17]);
    box(lantern, 0.32, 0.035, 0.035, iron, [0, 0, 0.17]);
    return lamp;
  }

  function addBench(parent, x, z, rotation = 0, scale = 1) {
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);
    bench.rotation.y = rotation;
    bench.scale.setScalar(scale);
    parent.add(bench);
    const wood = standard("#aa805a", 0.62, { map: woodMap });
    box(bench, 1.48, 0.15, 0.55, wood, [0, 0.64, 0]);
    box(bench, 1.5, 0.13, 0.09, standard("#9c7658", 0.7), [0, 0.92, -0.22]);
    for (const xOffset of [-0.55, 0.55]) {
      for (const zOffset of [-0.16, 0.16]) {
        box(bench, 0.075, 0.59, 0.075, darkMetal, [xOffset, 0.32, zOffset]);
      }
      box(bench, 0.08, 0.64, 0.08, darkMetal, [xOffset, 0.83, -0.22], {
        rotation: [-0.1, 0, 0]
      });
    }
  }

  function buildCity() {
    const group = new THREE.Group();
    group.name = "Olive Street · City";
    scene.add(group);
    world.groups.city = group;
    box(group, 82, 0.45, 82, standard("#a9b29a", 0.98), [0, -0.26, 0], { castShadow: false });
    box(group, 68, 0.11, 18, standard("#4e554f", 0.99), [0, -0.005, -1.5], { castShadow: false });
    box(group, 68, 0.095, 8.6, standard("#bbad95", 0.98), [0, 0.055, 9.18], { castShadow: false });
    box(group, 68, 0.095, 8.6, standard("#bbad95", 0.98), [0, 0.055, -12.18], { castShadow: false });
    box(group, 68, 0.06, 1.1, standard("#ddc9a5", 0.98), [0, 0.09, 5.38], { castShadow: false });
    box(group, 68, 0.06, 1.1, standard("#ddc9a5", 0.98), [0, 0.09, -7.88], { castShadow: false });
    box(group, 68, 0.065, 0.13, standard("#ead9b5", 0.94), [0, 0.096, -1.52], { castShadow: false });
    for (let x = -32; x <= 32; x += 4) {
      box(group, 1.12, 0.015, 0.08, standard("#e7ddc5", 0.94), [x, 0.061, -1.5], { castShadow: false });
    }

    const plaza = new THREE.Group();
    plaza.position.set(0, 0, 0);
    group.add(plaza);
    box(plaza, 28, 0.15, 21, standard("#cabea2", 0.94), [0, 0.08, 0], { castShadow: false });
    box(plaza, 19, 0.018, 12, standard("#dfd1b4", 0.94), [0, 0.166, 0], { castShadow: false });
    for (let x = -8; x <= 8; x += 2) {
      box(plaza, 0.024, 0.009, 11.6, standard("#bca88c", 0.93), [x, 0.18, 0], { castShadow: false });
    }
    for (let z = -5; z <= 5; z += 1.8) {
      box(plaza, 18.8, 0.009, 0.023, standard("#bca88c", 0.93), [0, 0.18, z], { castShadow: false });
    }

    const palettes = {
      restaurant: { wall: "#ddc8a9", trim: "#8e7255", shadow: "#ad9878", door: "#4b5e49", awning: "#687f62", sign: "#304b3d", roof: "#965f48" },
      cafe: { wall: "#dfded0", trim: "#7c8975", shadow: "#aaa68d", door: "#445a50", awning: "#819684", sign: "#354b40", roof: "#8a7560" },
      market: { wall: "#c7d0bc", trim: "#79826e", shadow: "#8b8b74", door: "#455d4a", awning: "#ac7962", sign: "#536249", roof: "#708269" },
      boutique: { wall: "#e6d2c3", trim: "#9b7465", shadow: "#ad9880", door: "#54555e", awning: "#9e7774", sign: "#55434a", roof: "#92786c" },
      homes: { wall: "#d5d4bd", trim: "#8a856d", shadow: "#a79d80", door: "#536852", awning: "#989578", sign: "#485746", roof: "#8c6651" },
      bakery: { wall: "#e4d3b6", trim: "#a27a55", shadow: "#b09c7f", door: "#5b5141", awning: "#bd9468", sign: "#67503a", roof: "#9b694c" },
      bookshop: { wall: "#d5c7aa", trim: "#856b51", shadow: "#a49377", door: "#4b5e49", awning: "#8a7858", sign: "#3d5142", roof: "#8c604b" },
      cinema: { wall: "#c9c4c0", trim: "#777180", shadow: "#92848b", door: "#373847", awning: "#8e6269", sign: "#463948", roof: "#625661" },
      park: { wall: "#cad4c0", trim: "#788b70", shadow: "#91a184", door: "#52694e", awning: "#8ea17e", sign: "#3e5844", roof: "#71866c" },
      music: { wall: "#d5c5b2", trim: "#8c6955", shadow: "#a88a72", door: "#4d534c", awning: "#987c68", sign: "#444b44", roof: "#795c50" }
    };

    const locations = [
      { id: "restaurant", x: -7.4, z: -13.1, width: 7.3, depth: 4.35, floors: 2, name: "THE LITTLE OLIVE", label: "LITTLE OLIVE", palette: palettes.restaurant, role: "A SUNNY TABLE & SOMETHING GOOD" },
      { id: "cafe", x: 1.0, z: -13.3, width: 7.1, depth: 4.5, floors: 2, name: "PAPER & STEAM", label: "PAPER & STEAM", palette: palettes.cafe, role: "COFFEE · BOOKS · SLOW MORNINGS" },
      { id: "boutique", x: 10, z: -13.4, width: 7.2, depth: 4.6, floors: 2, name: "JUNE FLOWERS", label: "JUNE FLOWERS", palette: palettes.boutique, role: "SOMETHING LOVELY FOR SOMEONE" },
      { id: "bookshop", x: -25.2, z: -13.0, width: 6.2, depth: 4.25, floors: 2, name: "FERN & FOLIO BOOKSHOP", label: "FERN & FOLIO", palette: palettes.bookshop, role: "A QUIET NOOK · A GOOD STORY", description: "Fern & Folio has a new shelf of neighborhood stories." },
      { id: "cinema", x: 21.3, z: -13.2, width: 6.8, depth: 4.4, floors: 2, name: "MOONBEAM CINEMA", label: "MOONBEAM", palette: palettes.cinema, role: "OLD FAVORITES · NEW FRIENDS", description: "Moonbeam Cinema is saving you a seat for tonight's film." },
      { id: "market", x: -9.0, z: 13.1, width: 8.1, depth: 4.55, floors: 2, name: "MEADOW MARKET", label: "MEADOW MARKET", palette: palettes.market, role: "GROWN CLOSE · PICKED THIS MORNING" },
      { id: "home", x: 1.6, z: 13.4, width: 8.2, depth: 4.65, floors: 2, name: "OLIVE STREET HOMES", label: "OLIVE STREET", palette: palettes.homes, role: "A FRONT DOOR WITH YOUR NAME ON IT", shape: "terrace" },
      { id: "bakery", x: 11.2, z: 13.4, width: 7.1, depth: 4.5, floors: 2, name: "MILLER STREET BAKERY", label: "MILLER STREET", palette: palettes.bakery, role: "SLOW-BAKED · WARM BAG · WALK HOME" },
      { id: "park", x: -23.2, z: 13.3, width: 6.3, depth: 4.3, floors: 1, name: "WILLOW PARK PAVILION", label: "WILLOW PARK", palette: palettes.park, role: "SHADE TREES · OPEN AIR · ROOM TO PLAY", description: "Willow Park is blooming today. Take a slow walk under the trees." },
      { id: "music", x: 21.8, z: 13.3, width: 6.5, depth: 4.4, floors: 2, name: "CRESCENT MUSIC HOUSE", label: "CRESCENT MUSIC", palette: palettes.music, role: "LOCAL RECORDS · LITTLE CONCERTS", description: "Crescent Music House has a local band playing this weekend." }
    ];
    locations.forEach((location) => {
      const building = addFacade(
        group, location.x, location.z, location.width, location.depth,
        location.floors, location.palette, location.name, location.label, location.shape || "gable"
      );
      world.cityDoors[location.id] = {
        id: location.id,
        position: new THREE.Vector3(
          location.x + Math.min(location.width * 0.26, 1.2),
          0.12,
          location.z > 0 ? location.z + location.depth / 2 + 1.4 : location.z + location.depth / 2 + 1.4
        ),
        screen: location.id === "market" || location.id === "boutique" ? "market" :
          location.id === "home" ? "home" :
            location.id === "restaurant" ? "restaurant" : "city",
        name: location.name,
        description: location.description || location.role
      };
      building.userData.locationId = location.id;
      building.userData.interactive = true;
      world.clickTargets.push(building);

      const marker = sign(group, "✦", [location.x, 6.05, location.z], 0.37, 0.3, [0, 0, 0], {
        background: location.palette.sign,
        size: 78,
        emissive: true
      });
      marker.position.y = 5.95;
      marker.userData.locationId = location.id;
      marker.userData.interactive = true;
      world.clickTargets.push(marker);
    });

    for (let index = 0; index < 9; index++) {
      const x = -28 + index * 7.1;
      addTree(group, x, 12.35, random(0.78, 1.05), index);
      if (index % 2 === 0) addTree(group, x + 3.1, -8.55, random(0.67, 0.9), index + 4);
      addStreetLamp(group, x + 1.2, 7.1, Math.PI);
      if (index % 2 === 1) addStreetLamp(group, x + 1.2, -7.35, 0);
      addBench(group, x + 2.1, 8.45, Math.PI);
    }

    for (let x = -30; x <= 30; x += 5.7) {
      const pathPatch = new THREE.Group();
      pathPatch.position.set(x, 0.11, random(7.7, 9.1));
      group.add(pathPatch);
      box(pathPatch, random(0.8, 1.25), 0.045, random(0.8, 1.2), standard(["#8b9775", "#9c9b76", "#b2a183"][Math.floor(Math.random() * 3)], 0.96), [0, 0.018, 0], {
        rotation: [0, random(-0.18, 0.18), 0]
      });
      addPotPlant(group, x - 1.7, 0.12, 9.65, 0.73);
    }

    const centerKiosk = new THREE.Group();
    centerKiosk.position.set(0, 0, -0.3);
    group.add(centerKiosk);
    cylinder(centerKiosk, 0.3, 0.32, 0.26, oak, [0, 0.25, 0], 18);
    cylinder(centerKiosk, 0.12, 0.14, 1.1, darkMetal, [0, 0.93, 0], 12);
    cylinder(centerKiosk, 2.1, 0.1, 0.12, standard("#e2c99e", 0.65), [0, 1.53, 0], 8);
    cylinder(centerKiosk, 0.2, 0.2, 0.58, standard("#bd8b5e", 0.79), [0, 0.58, 0], 12);
    sign(centerKiosk, "OLIVE STREET", [0, 0.98, 0.33], 1.1, 0.35, [0, 0, 0], { size: 55, background: "#304938" });

    for (let index = 0; index < 12; index++) {
      const visitor = makeAvatar(group, {
        x: random(-21, 20), z: random(-5.4, 5.4), scale: random(0.76, 0.9),
        skin: skinPalette[index % skinPalette.length],
        hair: hairPalette[(index + 2) % hairPalette.length],
        shirt: bodyPalette[(index + 1) % bodyPalette.length],
        apron: index % 2 ? "#e4d8c6" : "#65795f",
        trousers: index % 3 ? "#544f47" : "#48576a",
        hairStyle: index % 3 === 0 ? "curls" : index % 3 === 1 ? "bun" : "short"
      });
      visitor.root.userData.pedestrian = true;
      visitor.root.userData.walkOrigin = visitor.root.position.clone();
      visitor.root.userData.walkOffset = random(0, Math.PI * 2);
      visitor.root.userData.walkRadius = random(1.1, 3.5);
      world.npcActors.push(visitor);
    }

    const parkPlanters = [[-22, 2], [-19, -4], [19, 3], [22, -3], [-15, -4], [15, 4]];
    parkPlanters.forEach(([x, z], index) => {
      addTree(group, x, z, 0.76, index + 5);
      box(group, 1.34, 0.29, 1.32, standard("#9b7452", 0.88), [x, 0.22, z]);
      box(group, 1.25, 0.1, 1.23, standard("#667756", 0.97), [x, 0.42, z]);
      for (let rock = 0; rock < 6; rock++) {
        sphere(group, 0.07, standard("#a89b81", 0.96), [x + random(-0.5, 0.5), 0.49, z + random(-0.45, 0.45)], [1.3, 0.4, 1], 8);
      }
    });

    for (let x = -32; x < 32; x += 1) {
      cylinder(group, 0.013, 0.013, 0.23, standard("#dbcbb1", 0.94), [x + 0.5, 0.18, 5.85], 5);
      cylinder(group, 0.013, 0.013, 0.23, standard("#dbcbb1", 0.94), [x + 0.5, 0.18, -8.35], 5);
    }
    makePlayer(group, [0, 0.14, 1.6]);
    setGroupVisibility(group, false);
    return group;
  }

  function addRestaurantTable(parent, x, z, style = 0) {
    const table = new THREE.Group();
    table.position.set(x, 0, z);
    parent.add(table);
    const topMat = standard(style % 2 === 0 ? "#a97953" : "#8e7158", 0.45, { map: woodMap });
    cylinder(table, 0.66, 0.69, 0.13, topMat, [0, 0.83, 0], 40);
    cylinder(table, 0.25, 0.3, 0.62, standard("#71543e", 0.58), [0, 0.42, 0], 14);
    cylinder(table, 0.4, 0.41, 0.1, standard("#654b38", 0.57), [0, 0.09, 0], 16);
    for (const sign of [-1, 1]) {
      const seat = new THREE.Group();
      seat.position.set(sign * 0.98, 0, 0);
      table.add(seat);
      box(seat, 0.55, 0.16, 0.48, standard(sign > 0 ? "#718574" : "#b57f62", 0.67), [0, 0.52, 0]);
      box(seat, 0.54, 0.49, 0.13, standard(sign > 0 ? "#667e69" : "#a87158", 0.68), [0, 0.81, -0.18]);
      for (const legX of [-0.2, 0.2]) {
        box(seat, 0.055, 0.5, 0.055, darkMetal, [legX, 0.24, -0.14]);
        box(seat, 0.055, 0.5, 0.055, darkMetal, [legX, 0.24, 0.14]);
      }
    }
    for (const side of [-1, 1]) {
      const plate = new THREE.Group();
      plate.position.set(side * 0.33, 0.915, 0.1);
      table.add(plate);
      cylinder(plate, 0.165, 0.16, 0.015, standard("#f1eadb", 0.28), [0, 0, 0], 24, { rotation: [Math.PI / 2, 0, 0] });
      cylinder(plate, 0.112, 0.111, 0.009, standard("#fcf8ee", 0.25), [0, 0.015, 0], 24, { rotation: [Math.PI / 2, 0, 0] });
      cylinder(plate, 0.023, 0.024, 0.28, standard("#b6a181", 0.35, { metalness: 0.18 }), [side * 0.22, 0.01, 0], 8);
    }
    addPotPlant(table, 0, 0.91, -0.16, 0.4, "#9e7659");
    return table;
  }

  function addKitchenRange(parent, x, z) {
    const station = new THREE.Group();
    station.position.set(x, 0, z);
    parent.add(station);
    const stainless = standard("#717772", 0.31, { metalness: 0.75 });
    const steelHighlight = standard("#c3c4b8", 0.26, { metalness: 0.62 });
    box(station, 3.9, 0.21, 0.95, steelHighlight, [0, 1.04, 0]);
    box(station, 3.6, 0.89, 0.76, stainless, [0, 0.53, 0]);
    box(station, 3.74, 0.09, 0.86, standard("#39413b", 0.43), [0, 0.89, 0.015]);
    box(station, 3.5, 0.14, 0.79, steelHighlight, [0, 1.15, 0]);
    for (let index = 0; index < 4; index++) {
      const bx = -1.31 + index * 0.86;
      cylinder(station, 0.28, 0.28, 0.035, darkMetal, [bx, 1.19, 0.03], 28);
      cylinder(station, 0.16, 0.17, 0.027, standard("#955c39", 0.34, { emissive: "#df6c26", emissiveIntensity: 0.32 }), [bx, 1.22, 0.03], 18);
      for (let pin = 0; pin < 3; pin++) {
        cylinder(station, 0.027, 0.028, 0.16, darkMetal, [bx + [-0.18, 0.18, 0][pin], 1.29, 0.035 + [0.12, 0.12, -0.2][pin]], 8);
      }
    }
    box(station, 3.86, 0.035, 0.04, standard("#e0c393", 0.32, { metalness: 0.28 }), [0, 1.28, 0.475]);
    for (let index = 0; index < 3; index++) {
      box(station, 0.78, 0.018, 0.012, steelHighlight, [-1.22 + index * 1.16, 0.49, 0.385], { castShadow: false });
      cylinder(station, 0.05, 0.05, 0.07, standard("#343c37", 0.35, { metalness: 0.4 }), [-1.22 + index * 1.16, 0.49, 0.421], 12, {
        rotation: [Math.PI / 2, 0, 0]
      });
    }
    return station;
  }

  function buildRestaurant() {
    const group = new THREE.Group();
    group.name = "The Little Olive · Restaurant";
    scene.add(group);
    world.groups.restaurant = group;

    box(group, 19, 0.38, 15, standard("#a49b85", 0.92), [0, -0.21, 0], { castShadow: false });
    box(group, 17.8, 0.095, 13.7, standard("#b49c79", 0.76, { map: woodMap }), [0, 0.005, 0], { castShadow: false });
    for (let x = -8; x <= 8; x += 1.02) {
      box(group, 0.017, 0.005, 13.3, standard("#8b765f", 0.98), [x, 0.057, 0], { castShadow: false });
    }

    box(group, 18, 8.1, 0.4, plaster, [0, 4.0, -6.9]);
    box(group, 0.42, 7.4, 13.65, plaster, [-8.85, 3.72, 0]);
    box(group, 0.42, 7.4, 13.65, ivory, [8.85, 3.72, 0]);
    box(group, 17.8, 0.26, 13.6, standard("#f0e5cf", 0.78), [0, 7.95, 0]);
    box(group, 18, 0.26, 0.26, standard("#85644a", 0.66), [0, 0.32, -6.64]);
    box(group, 0.22, 0.26, 13.5, standard("#85644a", 0.66), [-8.63, 0.32, 0]);
    box(group, 0.22, 0.26, 13.5, standard("#85644a", 0.66), [8.63, 0.32, 0]);

    const backWall = new THREE.Group();
    backWall.position.set(0, 0, -6.55);
    group.add(backWall);
    box(backWall, 17.2, 2.9, 0.22, sageWall, [0, 3.03, 0]);
    box(backWall, 17.2, 2.96, 0.19, standard("#d5c6a9", 0.9, { map: tileMap }), [0, 5.95, 0]);
    for (let x = -8; x < 8; x += 0.52) {
      for (let y = 4.54; y < 7.25; y += 0.52) {
        box(backWall, 0.024, 0.026, 0.02, standard("#af9b80", 0.9), [x, y, 0.12], { castShadow: false });
      }
    }
    const kitchenOpening = box(backWall, 5.6, 2.8, 0.3, standard("#1d2c23", 0.9), [-3.9, 2.48, 0.02]);
    kitchenOpening.castShadow = false;
    box(backWall, 5.85, 0.12, 0.5, oak, [-3.9, 3.9, 0.09]);
    box(backWall, 5.72, 0.07, 0.25, standard("#d3b78d", 0.62), [-3.9, 3.83, 0.23]);
    sign(backWall, "A LITTLE OLIVE", [1.1, 5.88, 0.17], 4.9, 0.75, [0, 0, 0], { background: "#354f3e", size: 64 });
    box(backWall, 5.6, 0.075, 0.23, oak, [-3.9, 3.77, 0.11]);
    addPotPlant(backWall, -6.6, 0.11, 0.3, 1.15, "#9e7659");
    addPotPlant(backWall, 6.0, 0.11, 0.3, 1.05, "#b88163");

    const windowFrame = standard("#efe7d4", 0.46);
    for (const side of [-1, 1]) {
      const wx = side * 8.5;
      const wall = side < 0 ? "west" : "east";
      addWindow(group, wx, 4.14, -1.4, 2.7, 3.0, wall, true);
      if (wall === "west") {
        box(group, 0.14, 3.04, 2.88, windowFrame, [wx + 0.1, 4.14, -1.4]);
        box(group, 0.12, 0.08, 2.78, windowFrame, [wx + 0.15, 4.14, -1.4]);
      } else {
        box(group, 2.86, 3.04, 0.14, windowFrame, [wx, 4.14, -1.4]);
        box(group, 2.78, 0.08, 0.12, windowFrame, [wx, 4.14, -1.4]);
      }
      for (const z of [-2.7, -0.1]) {
        cylinder(group, 0.023, 0.023, 2.7, darkMetal, [side < 0 ? wx + 0.12 : wx, 2.6, z], 8);
      }
    }

    const diningAreas = [
      { x: 4.5, z: -2.35, index: 0 },
      { x: 4.5, z: 1.2, index: 1 },
      { x: 0.6, z: -2.35, index: 2 },
      { x: 0.6, z: 1.2, index: 3 }
    ];
    world.seats = [];
    diningAreas.forEach((item, index) => {
      const table = addRestaurantTable(group, item.x, item.z, index);
      addShadow(group, item.x, item.z, 2.5, 1.6);
      world.seats.push(new THREE.Vector3(item.x - 1.02, 0.06, item.z));
      if (index % 2 === 0) {
        cylinder(group, 0.11, 0.12, 0.38, standard("#8b6651", 0.49), [item.x - 0.42, 1.23, item.z + 0.16], 12);
        sphere(group, 0.15, standard("#eee0c7", 0.26), [item.x - 0.42, 1.46, item.z + 0.16], [1.2, 0.18, 1.2], 12);
      }
    });

    for (let index = 0; index < 4; index++) {
      const x = -7.1 + (index % 2) * 1.78;
      const z = -3.25 + Math.floor(index / 2) * 1.55;
      const counter = box(group, 1.57, 0.98, 1.24, oak, [x, 0.49, z]);
      box(group, 1.64, 0.11, 1.31, standard(index === 0 ? "#687f63" : "#e7dfd0", 0.34), [x, 1.01, z]);
      box(group, 1.36, 0.45, 0.055, standard("#584333", 0.78), [x, 0.5, z + 0.63]);
      for (let leg = 0; leg < 4; leg++) {
        const lx = x + (leg < 2 ? -0.55 : 0.55);
        const lz = z + (leg % 2 ? 0.42 : -0.42);
        box(group, 0.09, 0.78, 0.09, standard("#594939", 0.62), [lx, 0.4, lz]);
      }
      if (index === 0) {
        cylinder(group, 0.22, 0.24, 0.43, standard("#afb0a8", 0.24, { metalness: 0.64 }), [x, 1.32, z], 28);
        sphere(group, 0.16, standard("#cf6038", 0.26, { emissive: "#bd4f25", emissiveIntensity: 0.28 }), [x, 1.55, z], [0.82, 0.27, 0.82], 14);
        for (let herb = 0; herb < 4; herb++) {
          sphere(group, 0.035, standard("#6e8b5b", 0.8), [x + random(-0.1, 0.1), 1.74, z + random(-0.13, 0.13)], [0.8, 1.6, 1], 8);
        }
      } else if (index === 1) {
        box(group, 0.65, 0.07, 0.45, standard("#d9d4c7", 0.32, { metalness: 0.4 }), [x, 1.13, z]);
        box(group, 0.3, 0.29, 0.22, standard("#4d5c4d", 0.29, { metalness: 0.56 }), [x, 1.29, z]);
        for (let button = 0; button < 3; button++) {
          sphere(group, 0.026, standard(["#b17f53", "#617d6a", "#d4b37f"][button], 0.25), [x - 0.2 + button * 0.2, 1.27, z + 0.118], [1, 1, 0.4], 8);
        }
      } else {
        for (let item = 0; item < 3; item++) {
          sphere(group, 0.12, standard(["#bf7457", "#7d965f", "#d5ae6a"][item], 0.81), [x - 0.4 + item * 0.36, 1.18, z], [0.9, 0.7, 0.9], 10);
        }
      }
      world.cookingStation = new THREE.Vector3(-7.0, 0.1, -0.8);
    }

    box(group, 3.0, 0.84, 0.72, oak, [5.45, 0.42, -4.7]);
    box(group, 3.15, 0.11, 0.84, standard("#829174", 0.46), [5.45, 0.89, -4.7]);
    for (let glass = 0; glass < 5; glass++) {
      const x = 4.45 + glass * 0.48;
      cylinder(group, 0.12, 0.15, 0.5, standard(["#e9dfc8", "#e3d0a8", "#b3c1a4"][glass % 3], 0.21, {
        transparent: true, opacity: 0.75
      }), [x, 1.17, -4.71], 18);
      cylinder(group, 0.13, 0.13, 0.05, standard("#ddcca8", 0.24), [x, 1.45, -4.71], 16);
    }

    const frontDoor = new THREE.Group();
    frontDoor.position.set(0.9, 0, 6.84);
    group.add(frontDoor);
    box(frontDoor, 1.78, 3.1, 0.25, standard("#64503a", 0.64), [0, 1.55, 0]);
    box(frontDoor, 1.45, 2.83, 0.11, standard("#465b47", 0.48), [0, 1.48, 0.09]);
    box(frontDoor, 0.76, 2.2, 0.08, glass, [0, 1.73, 0.16], { castShadow: false });
    box(frontDoor, 0.06, 2.1, 0.05, standard("#e0c99c", 0.38, { metalness: 0.3 }), [0, 1.72, 0.23]);
    box(frontDoor, 0.05, 2.05, 0.05, standard("#e0c99c", 0.38, { metalness: 0.3 }), [-0.34, 1.72, 0.23]);
    sphere(frontDoor, 0.055, standard("#dbb572", 0.28, { metalness: 0.68 }), [0.52, 1.38, 0.22], [1, 1, 0.55], 10);
    box(frontDoor, 2.48, 0.15, 0.47, oak, [0, 3.16, 0.15]);
    sign(frontDoor, "WELCOME, TAKE YOUR TIME", [0, 3.45, 0.4], 2.33, 0.24, [0, 0, 0], {
      background: "#354b3c", size: 40
    });
    for (let index = 0; index < 6; index++) {
      const left = index < 3;
      const x = left ? -0.98 - index * 0.17 : 0.98 + (index - 3) * 0.17;
      sphere(frontDoor, random(0.08, 0.13), standard(index % 2 ? "#718861" : "#b89a69", 0.86), [x, 3.1 + random(0.04, 0.2), 0.34], [1, 1.1, 0.7], 10);
    }

    const restaurantLight = new THREE.PointLight("#ffe2b7", 32, 12, 1.8);
    restaurantLight.position.set(-1.6, 5.1, 1.6);
    group.add(restaurantLight);
    const pendantMaterial = standard("#f4d5a5", 0.22, { emissive: "#ffc779", emissiveIntensity: 1.9 });
    for (const [x, z] of [[-5.3, 2.2], [0.5, 2.0], [5.0, 0.1]]) {
      cylinder(group, 0.017, 0.017, 1.1, darkMetal, [x, 7.24, z], 8);
      sphere(group, 0.17, standard("#314739", 0.47), [x, 6.72, z], [1.7, 0.52, 1.55], 16);
      sphere(group, 0.11, pendantMaterial, [x, 6.53, z], [1.1, 0.6, 1.1], 14);
      const pendant = new THREE.PointLight("#f6d29b", 6, 5, 2);
      pendant.position.set(x, 6.35, z);
      group.add(pendant);
    }

    const wallArt = sign(group, "SLOW FOOD · KIND PEOPLE", [-8.5, 5.75, -4.2], 2.2, 0.7, [0, Math.PI / 2, 0], {
      background: "#50604b", size: 42
    });
    box(group, 0.13, 1.0, 3.1, oak, [-8.57, 5.1, -4.2]);
    for (let frame = 0; frame < 3; frame++) {
      const frameZ = -5.3 + frame * 1.1;
      box(group, 0.12, 0.78, 0.8, oak, [-8.54, 5.05, frameZ]);
      box(group, 0.06, 0.62, 0.62, standard(["#d5a273", "#667a5b", "#9b715d"][frame], 0.88), [-8.43, 5.05, frameZ]);
    }

    makePlayer(group, [0.25, 0.07, 4.4]);
    setGroupVisibility(group, false);
    return group;
  }

  function buildShop() {
    const group = new THREE.Group();
    group.name = "Meadow Market · Shopping";
    scene.add(group);
    world.groups.market = group;
    box(group, 19, 0.38, 14, standard("#a79d85", 0.9), [0, -0.2, 0], { castShadow: false });
    box(group, 17, 0.095, 12, standard("#bca27b", 0.79, { map: woodMap }), [0, 0, 0], { castShadow: false });
    box(group, 18, 7.6, 0.32, ivory, [0, 3.8, -6.15]);
    box(group, 0.35, 7.5, 12.6, sageWall, [-8.8, 3.7, 0]);
    box(group, 0.35, 7.5, 12.6, sageWall, [8.8, 3.7, 0]);
    box(group, 18, 0.22, 12.8, ivory, [0, 7.5, 0]);
    sign(group, "MEADOW MARKET", [-1.5, 5.8, -5.95], 5.0, 0.78, [0, 0, 0], { background: "#3d593f", size: 67 });
    for (const x of [-7, -3.8, -0.6, 2.6, 5.8]) {
      addWindow(group, x, 4.15, -5.9, 1.16, 2.15, "front", true);
      box(group, 1.4, 0.08, 0.3, oak, [x, 2.92, -5.7]);
      for (let item = 0; item < 3; item++) {
        const boxColor = ["#677b58", "#bf8b58", "#e1c58f"][item];
        box(group, 0.27, random(0.22, 0.38), 0.22, standard(boxColor, 0.83), [x - 0.4 + item * 0.4, 3.1, -5.6]);
      }
    }

    for (let side = -1; side <= 1; side += 2) {
      for (let shelf = 0; shelf < 3; shelf++) {
        const z = -3.0 + shelf * 3.2;
        box(group, 0.25, 2.36, 3.3, oak, [side * 7.45, 1.18, z]);
        for (let level = 0; level < 3; level++) {
          box(group, 0.49, 0.11, 2.86, standard("#92724f", 0.66), [side * 7.05, 0.58 + level * 0.73, z]);
          for (let item = 0; item < 5; item++) {
            const hue = ["#8b9b67", "#c18561", "#ddc89e", "#778895", "#b29a69"][(item + level) % 5];
            const product = box(group, 0.28, random(0.28, 0.48), 0.36, standard(hue, 0.84), [
              side * 6.78, 0.76 + level * 0.72, z - 1.05 + item * 0.52
            ]);
            product.rotation.x = random(-0.06, 0.06);
          }
        }
      }
    }

    const marketTable = new THREE.Group();
    marketTable.position.set(-0.3, 0, -0.35);
    group.add(marketTable);
    box(marketTable, 3.75, 0.16, 1.54, oak, [0, 1.05, 0]);
    box(marketTable, 3.56, 0.06, 1.39, standard("#75876a", 0.79), [0, 1.16, 0]);
    for (const x of [-1.62, 1.62]) {
      for (const z of [-0.58, 0.58]) box(marketTable, 0.1, 1.0, 0.1, darkMetal, [x, 0.5, z]);
    }
    for (let basket = 0; basket < 3; basket++) {
      const bx = -1.14 + basket * 1.15;
      box(marketTable, 0.89, 0.28, 0.81, standard("#9b7954", 0.82), [bx, 1.34, 0]);
      for (let fruit = 0; fruit < 7; fruit++) {
        const angle = fruit * 2.399;
        const food = sphere(marketTable, random(0.13, 0.18), standard(["#b9654d", "#78905d", "#d9b469"][basket], 0.58), [
          bx + Math.cos(angle) * random(0.1, 0.27), 1.48 + random(0, 0.1), Math.sin(angle) * random(0.11, 0.29)
        ], [1, 0.92, 1], 12);
        food.userData.fruit = true;
      }
    }
    for (let index = 0; index < 3; index++) {
      const crate = box(group, 1.16, 0.57, 0.94, standard("#ab784f", 0.81, { map: woodMap }), [-5.7 + index * 1.25, 0.31, 4.1]);
      box(group, 1.03, 0.1, 0.85, standard("#81905f", 0.85), [-5.7 + index * 1.25, 0.65, 4.1]);
      for (let apple = 0; apple < 4; apple++) sphere(group, 0.13, standard(["#9f6047", "#758657", "#d2ae66"][apple % 3], 0.65), [-6.0 + index * 1.25 + (apple % 2) * 0.42, 0.79, 3.88 + Math.floor(apple / 2) * 0.4], [1, 0.88, 1], 12);
    }
    const shopLight = new THREE.PointLight("#fff0d3", 29, 16, 1.75);
    shopLight.position.set(-0.4, 5.8, 0.4);
    group.add(shopLight);
    for (const x of [-4.7, 2.8]) {
      sphere(group, 0.17, standard("#51634e", 0.5), [x, 6.6, -0.1], [1.7, 0.42, 1.6], 14);
      const glow = new THREE.PointLight("#f5d9a8", 4, 4, 2);
      glow.position.set(x, 6.36, -0.1);
      group.add(glow);
    }

    for (let index = 0; index < 4; index++) {
      const customer = makeAvatar(group, {
        x: random(-4, 4), z: 3.0 + index * 0.43, scale: 0.8,
        skin: skinPalette[(index + 1) % skinPalette.length],
        shirt: bodyPalette[(index + 2) % bodyPalette.length],
        hair: hairPalette[(index + 3) % hairPalette.length],
        trousers: "#514c45", hairStyle: index % 2 ? "curls" : "bun"
      });
      customer.root.userData.pedestrian = true;
      customer.root.userData.walkOrigin = customer.root.position.clone();
      customer.root.userData.walkOffset = index * 1.3;
      customer.root.userData.walkRadius = 0.5;
      world.npcActors.push(customer);
    }
    makePlayer(group, [1.0, 0.06, 4.55]);
    setGroupVisibility(group, false);
    return group;
  }

  function addSofa(parent, x, z, color = "#8b7765", rotation = 0, width = 2.5) {
    const sofa = new THREE.Group();
    sofa.position.set(x, 0, z);
    sofa.rotation.y = rotation;
    parent.add(sofa);
    const upholstery = standard(color, 0.92);
    box(sofa, width, 0.52, 0.94, upholstery, [0, 0.62, 0.08]);
    box(sofa, width, 0.54, 0.24, standard("#756457", 0.95), [0, 0.83, -0.33]);
    for (const side of [-1, 1]) {
      box(sofa, 0.27, 0.61, 0.95, standard(color, 0.92), [side * (width / 2 - 0.04), 0.65, 0.06]);
    }
    box(sofa, 0.08, 0.44, 0.13, standard("#614b3b", 0.76), [-width * 0.29, 0.32, -0.3]);
    box(sofa, 0.08, 0.44, 0.13, standard("#614b3b", 0.76), [width * 0.29, 0.32, -0.3]);
    for (let pillow = 0; pillow < 2; pillow++) {
      const cushion = box(sofa, 0.55, 0.4, 0.2, standard(pillow === 0 ? "#d6b78a" : "#b78169", 0.94), [
        pillow === 0 ? -0.49 : 0.49, 0.96, -0.12
      ], { rotation: [-0.17, 0, pillow === 0 ? -0.07 : 0.07] });
      cushion.geometry = new THREE.BoxGeometry(0.55, 0.4, 0.2, 3, 2, 2);
    }
    return sofa;
  }

  function addSideTable(parent, x, z) {
    const table = new THREE.Group();
    table.position.set(x, 0, z);
    parent.add(table);
    cylinder(table, 0.42, 0.39, 0.12, oakLight, [0, 0.62, 0], 32);
    cylinder(table, 0.17, 0.13, 0.52, standard("#806045", 0.59), [0, 0.32, 0], 16);
    cylinder(table, 0.3, 0.31, 0.09, standard("#785a43", 0.62), [0, 0.09, 0], 24);
    for (const angle of [0, 2.094, 4.188]) {
      cylinder(table, 0.035, 0.035, 0.34, standard("#795a40", 0.65), [Math.cos(angle) * 0.22, 0.17, Math.sin(angle) * 0.22], 8);
    }
    return table;
  }

  function buildHome() {
    const group = new THREE.Group();
    group.name = "Olive Street · Home";
    scene.add(group);
    world.groups.home = group;
    box(group, 18.2, 0.38, 14.2, standard("#8c8573", 0.93), [0, -0.23, 0], { castShadow: false });
    box(group, 17.2, 0.11, 13.1, standard("#9a7959", 0.7, { map: woodMap }), [0, 0.01, 0], { castShadow: false });
    box(group, 17.8, 7.3, 0.35, ivory, [0, 3.65, -6.5]);
    box(group, 0.35, 7.3, 12.8, plaster, [-8.65, 3.6, -0.1]);
    box(group, 0.35, 7.3, 12.8, plaster, [8.65, 3.6, -0.1]);
    box(group, 17.5, 0.28, 13.0, standard("#dfd7c6", 0.78), [0, 7.24, -0.05]);
    box(group, 18, 0.24, 0.23, oak, [0, 0.28, -6.28]);
    for (let plank = -8; plank < 8; plank++) {
      box(group, 0.016, 0.006, 12.8, standard("#826b53", 0.89), [plank + 0.5, 0.072, -0.05], { castShadow: false });
    }

    box(group, 5.75, 3.18, 0.23, standard("#1e2923", 0.9), [-4.95, 3.1, -6.24]);
    box(group, 5.23, 2.68, 0.08, standard("#d8e1d3", 0.79), [-4.95, 3.13, -6.09], { castShadow: false });
    box(group, 0.11, 2.75, 0.17, standard("#efe3cd", 0.62), [-4.95, 3.12, -6.01]);
    box(group, 5.3, 0.07, 0.25, standard("#efe3cd", 0.54), [-4.95, 3.13, -6.0]);
    box(group, 5.7, 0.18, 0.33, oakLight, [-4.95, 1.47, -6.0]);
    for (let pane = 0; pane < 6; pane++) {
      box(group, 0.035, 2.6, 0.12, standard("#e8e0d1", 0.57), [-7.32 + pane * 0.95, 3.1, -5.99]);
    }
    const outside = standard("#96ad91", 0.95, { emissive: "#76967a", emissiveIntensity: 0.13 });
    for (let tree = 0; tree < 5; tree++) sphere(group, 0.4 + (tree % 2) * 0.1, outside, [
      -7 + tree * 0.98, 3.3 + Math.sin(tree) * 0.24, -7.05
    ], [1.1, 1.42, 0.53], 12);

    box(group, 5.0, 2.9, 0.14, sageWall, [5.5, 4.0, -6.24]);
    sign(group, "HOME IS A FEELING", [5.4, 5.32, -6.12], 3.8, 0.64, [0, 0, 0], {
      background: "#4b614a", size: 57
    });
    for (let frame = 0; frame < 2; frame++) {
      const x = 4.08 + frame * 2.3;
      box(group, 1.04, 1.25, 0.08, oak, [x, 3.7, -6.06]);
      const art = new THREE.Group();
      art.position.set(x, 3.7, -6.0);
      group.add(art);
      if (frame === 0) {
        const artMat = standard("#c9865f", 0.9);
        addMesh(art, new THREE.TorusGeometry(0.31, 0.07, 8, 30), artMat, [0, 0, 0], { rotation: [0, 0, 0] });
        sphere(art, 0.15, standard("#758464", 0.9), [0, 0, 0.015], [1.7, 1, 0.25], 12);
      } else {
        sphere(art, 0.4, standard("#dcb980", 0.91), [0, 0, 0], [0.7, 1.15, 0.08], 12);
        for (let leaf = 0; leaf < 5; leaf++) {
          sphere(art, 0.13, standard("#77906d", 0.93), [-0.3 + leaf * 0.15, -0.2 + leaf * 0.12, 0.025], [1, 1.4, 0.32], 10);
        }
      }
    }

    const light = new THREE.PointLight("#ffdfb6", 37, 15, 1.65);
    light.position.set(-2.2, 5.95, 0.7);
    group.add(light);
    for (const x of [-5.5, 1.7, 6.1]) {
      cylinder(group, 0.018, 0.018, 0.79, darkMetal, [x, 6.85, 0], 8);
      sphere(group, 0.17, standard("#e3d9c4", 0.33), [x, 6.39, 0], [1.8, 0.65, 1.8], 16);
      const glow = new THREE.PointLight("#ffe1bc", 5, 5, 1.9);
      glow.position.set(x, 6.15, 0);
      group.add(glow);
    }

    const rugGroup = new THREE.Group();
    rugGroup.name = "home-rug";
    rugGroup.position.set(1.7, 0.09, -0.72);
    group.add(rugGroup);
    box(rugGroup, 5.3, 0.028, 3.05, standard("#a86252", 0.95), [0, 0, 0], { castShadow: false });
    box(rugGroup, 4.98, 0.016, 2.75, standard("#c28b6a", 0.96), [0, 0.016, 0], { castShadow: false });
    box(rugGroup, 4.5, 0.015, 2.32, standard("#d1aa79", 0.97), [0, 0.028, 0], { castShadow: false });
    for (let index = -2; index <= 2; index++) {
      box(rugGroup, 0.09, 0.012, 2.25, standard("#9e624d", 0.95), [index * 0.72, 0.04, 0], { castShadow: false });
    }

    addSofa(group, -1.25, -2.17, "#7b8b73", 0, 3.2);
    addSideTable(group, -3.7, -2.22);
    for (const item of furniture) {
      const personal = state.homeItems.includes(item.id);
      if (!personal) continue;
      if (item.id === "plant") addPotPlant(group, -5.8, 0.12, -3.6, 1.55, "#a77257");
      if (item.id === "lamp") {
        cylinder(group, 0.18, 0.18, 0.14, standard("#705741", 0.53), [4.85, 0.09, -3.58], 16);
        cylinder(group, 0.034, 0.034, 1.85, darkMetal, [4.85, 1.0, -3.58], 10);
        sphere(group, 0.37, standard("#f0d7a8", 0.41, { emissive: "#f0ca88", emissiveIntensity: 0.35 }), [4.85, 2.15, -3.58], [1.12, 0.8, 1.12], 14);
        const floorGlow = new THREE.PointLight("#ffdaa5", 8, 4, 2);
        floorGlow.position.set(4.85, 2.14, -3.58);
        group.add(floorGlow);
      }
      if (item.id === "rug") {
        rugGroup.children[0].material = standard("#a85a52", 0.95);
        rugGroup.children[1].material = standard("#cd8870", 0.96);
        rugGroup.children[2].material = standard("#dfb987", 0.97);
      }
      if (item.id === "books") {
        const shelf = new THREE.Group();
        shelf.position.set(6.6, 0, -4.4);
        group.add(shelf);
        box(shelf, 0.28, 2.4, 2.6, oak, [0, 1.2, 0]);
        for (let level = 0; level < 3; level++) {
          box(shelf, 0.34, 0.09, 2.5, oakLight, [0.1, 0.55 + level * 0.68, 0]);
          for (let book = 0; book < 5; book++) {
            const bookMesh = box(shelf, random(0.16, 0.23), random(0.37, 0.53), 0.33, standard(["#8b6254", "#60745f", "#b28c5f", "#75849a"][book % 4], 0.9), [
              0.25, 0.85 + level * 0.68, -1.0 + book * 0.45
            ]);
            bookMesh.rotation.x = random(-0.05, 0.05);
          }
        }
      }
      if (item.id === "painting") {
        box(group, 0.12, 1.35, 1.5, oak, [8.34, 4.35, 0.6]);
        const picture = new THREE.Group();
        picture.position.set(8.26, 4.35, 0.6);
        group.add(picture);
        box(picture, 0.04, 1.12, 1.27, standard("#7c9279", 0.9), [0, 0, 0]);
        sphere(picture, 0.36, standard("#edc384", 0.95), [0.04, 0.19, 0.008], [0.12, 1, 1.05], 12);
        for (let meadow = 0; meadow < 6; meadow++) {
          const crop = box(picture, 0.04, 0.04, 0.44, standard(meadow % 2 ? "#516c55" : "#7c986e", 0.96), [-0.015, -0.25 + meadow * 0.075, -0.45 + meadow * 0.18]);
          crop.rotation.y = random(-0.25, 0.25);
        }
      }
      if (item.id === "armchair") addSofa(group, -5.8, 0.1, "#9a6f69", 0.2, 1.85);
      if (item.id === "coffee-table") {
        const table = addSideTable(group, 1.6, 1.05);
        cylinder(table, 0.49, 0.47, 0.07, standard("#d4c6ad", 0.22, { metalness: 0.18 }), [0, 0.73, 0], 32);
        box(table, 0.35, 0.05, 0.26, standard("#687e63", 0.8), [-0.12, 0.8, 0.05], { rotation: [0, 0.08, 0] });
        cylinder(table, 0.055, 0.06, 0.11, standard("#c1855e", 0.34), [0.2, 0.82, -0.12], 12);
      }
      if (item.id === "dining-set") {
        addRestaurantTable(group, 5.35, 3.45, 1);
        addShadow(group, 5.35, 3.45, 2.4, 1.5);
      }
      if (item.id === "floor-cushions") {
        for (let cushion = 0; cushion < 4; cushion++) {
          const pillow = box(group, 0.84, 0.28, 0.72,
            standard(["#b77d68", "#71866f", "#c5a26e", "#8b7890"][cushion], 0.92),
            [-0.2 + (cushion % 2) * 0.95, 0.2, 2.6 + Math.floor(cushion / 2) * 0.85],
            { rotation: [0, cushion * 0.32, cushion % 2 ? -0.08 : 0.08] });
          pillow.geometry = new THREE.BoxGeometry(0.84, 0.28, 0.72, 3, 2, 2);
        }
      }
      if (item.id === "writing-desk") {
        const desk = new THREE.Group();
        desk.position.set(5.65, 0, 1.45);
        group.add(desk);
        box(desk, 2.35, 0.13, 1.05, oakLight, [0, 1.02, 0]);
        for (const x of [-0.98, 0.98]) {
          for (const z of [-0.38, 0.38]) box(desk, 0.11, 0.96, 0.11, oak, [x, 0.49, z]);
        }
        box(desk, 0.82, 0.06, 0.57, standard("#e6d9c2", 0.8), [-0.2, 1.12, 0.05], { rotation: [0, 0.08, 0] });
        cylinder(desk, 0.08, 0.09, 0.18, standard("#8b6651", 0.33), [0.76, 1.2, -0.15], 14);
        box(desk, 0.16, 0.18, 0.11, standard("#627c67", 0.6), [0.76, 1.36, -0.15]);
      }
      if (item.id === "wall-clock") {
        cylinder(group, 0.59, 0.59, 0.12, standard("#9a7550", 0.45), [0, 5.08, -6.03], 40, {
          rotation: [Math.PI / 2, 0, 0]
        });
        cylinder(group, 0.48, 0.48, 0.13, standard("#e6d6b8", 0.32), [0, 5.08, -5.94], 40, {
          rotation: [Math.PI / 2, 0, 0]
        });
        box(group, 0.04, 0.29, 0.05, darkMetal, [0, 5.15, -5.84], { rotation: [0, 0, 0.42] });
        box(group, 0.3, 0.04, 0.05, darkMetal, [0.11, 5.02, -5.84], { rotation: [0, 0, -0.2] });
      }
      if (item.id === "screen") {
        const screen = new THREE.Group();
        screen.position.set(2.8, 0, 3.2);
        group.add(screen);
        for (let panel = 0; panel < 3; panel++) {
          const x = (panel - 1) * 0.72;
          box(screen, 0.68, 2.65, 0.11, standard(["#71816a", "#b98168", "#d0b17a"][panel], 0.81), [x, 1.4, 0], {
            rotation: [0, panel % 2 ? 0.08 : -0.08, 0]
          });
          box(screen, 0.54, 2.35, 0.045, standard("#e9d8b8", 0.88), [x, 1.4, 0.07]);
          for (let leaf = 0; leaf < 3; leaf++) {
            sphere(screen, 0.18, standard("#71866b", 0.92), [x + (leaf - 1) * 0.13, 1.1 + leaf * 0.24, 0.1], [1.1, 0.65, 0.25], 10);
          }
        }
      }
      if (item.id === "kitchen-cart") {
        const cart = new THREE.Group();
        cart.position.set(-6.3, 0, 2.15);
        group.add(cart);
        box(cart, 1.45, 0.12, 0.8, oakLight, [0, 1.05, 0]);
        box(cart, 1.32, 0.1, 0.72, standard("#d7c6a9", 0.46), [0, 0.5, 0]);
        for (const x of [-0.6, 0.6]) {
          for (const z of [-0.3, 0.3]) {
            cylinder(cart, 0.09, 0.1, 0.12, darkMetal, [x, 0.12, z], 10);
            cylinder(cart, 0.035, 0.035, 0.78, oak, [x, 0.76, z], 8);
          }
        }
        cylinder(cart, 0.15, 0.17, 0.35, standard("#b17a57", 0.4), [-0.33, 1.28, 0], 16);
        sphere(cart, 0.12, standard("#82916f", 0.82), [0.31, 1.2, 0.04], [1.3, 0.65, 1.1], 12);
      }
      if (item.id === "record-player") {
        const cabinet = new THREE.Group();
        cabinet.position.set(3.9, 0, 4.65);
        group.add(cabinet);
        box(cabinet, 1.35, 0.5, 1.0, oak, [0, 0.5, 0]);
        box(cabinet, 1.45, 0.1, 1.08, oakLight, [0, 0.81, 0]);
        cylinder(cabinet, 0.34, 0.34, 0.04, darkMetal, [-0.17, 0.88, 0], 32);
        cylinder(cabinet, 0.07, 0.08, 0.06, standard("#d5b36f", 0.33), [-0.17, 0.91, 0], 16);
        line(cabinet, [[0.38, 0.96, -0.22], [0.15, 0.96, -0.11], [0.05, 0.9, -0.04]], darkMetal, 0.025);
        for (let speaker = 0; speaker < 2; speaker++) {
          cylinder(cabinet, 0.12, 0.12, 0.03, darkMetal, [0.48, 0.5, -0.23 + speaker * 0.46], 14, {
            rotation: [0, 0, Math.PI / 2]
          });
        }
      }
      if (item.id === "coat-rack") {
        cylinder(group, 0.28, 0.3, 0.12, oak, [7.3, 0.09, 4.8], 16);
        cylinder(group, 0.06, 0.07, 2.1, darkMetal, [7.3, 1.15, 4.8], 10);
        sphere(group, 0.24, oak, [7.3, 2.24, 4.8], [1, 0.38, 1], 12);
        for (let hook = 0; hook < 5; hook++) {
          const angle = hook * Math.PI * 0.4;
          cylinder(group, 0.03, 0.035, 0.35, darkMetal, [
            7.3 + Math.cos(angle) * 0.16, 1.95, 4.8 + Math.sin(angle) * 0.16
          ], 8, { rotation: [0, angle, Math.PI / 2] });
          sphere(group, 0.055, standard("#b8795e", 0.6), [
            7.3 + Math.cos(angle) * 0.31, 1.85, 4.8 + Math.sin(angle) * 0.31
          ], [1.4, 1, 0.8], 8);
        }
      }
      if (item.id === "hanging-garden") {
        for (let basket = 0; basket < 3; basket++) {
          const x = -6.7 + basket * 1.15;
          cylinder(group, 0.23, 0.3, 0.24, standard("#a37655", 0.88), [x, 5.45, -1.6], 14);
          for (let leaf = 0; leaf < 4; leaf++) {
            capsule(group, 0.035, 0.34 + leaf * 0.08, standard("#6f8b68", 0.9), [
              x - 0.12 + leaf * 0.08, 5.13 - leaf * 0.04, -1.62
            ]);
          }
        }
      }
      if (item.id === "window-seat") {
        box(group, 3.15, 0.4, 0.72, oak, [0.0, 0.48, -5.05]);
        box(group, 3.04, 0.2, 0.78, standard("#788b76", 0.91), [0.0, 0.78, -5.05]);
        for (let cushion = 0; cushion < 3; cushion++) {
          box(group, 0.83, 0.1, 0.6, standard(["#c79a72", "#d2c19f", "#8b9b81"][cushion], 0.95), [
            -0.97 + cushion * 0.97, 0.92, -5.05
          ]);
        }
      }
      if (item.id === "telescope") {
        const telescope = new THREE.Group();
        telescope.position.set(-0.3, 0, 4.55);
        group.add(telescope);
        cylinder(telescope, 0.08, 0.09, 1.35, standard("#667b76", 0.28, { metalness: 0.55 }), [0, 1.55, 0], 12, {
          rotation: [0, 0, -0.48]
        });
        cylinder(telescope, 0.16, 0.19, 0.15, standard("#d1b279", 0.3, { metalness: 0.3 }), [0.29, 1.84, 0], 12);
        for (const leg of [-1, 0, 1]) {
          cylinder(telescope, 0.035, 0.04, 1.15, darkMetal, [leg * 0.38, 0.65, leg === 0 ? 0.38 : -0.19], 8, {
            rotation: [0, 0, leg * 0.4]
          });
        }
      }
      if (item.id === "aquarium") {
        const tank = new THREE.Group();
        tank.position.set(-6.55, 0, 4.1);
        group.add(tank);
        box(tank, 1.85, 1.18, 0.95, standard("#7c9f96", 0.16, { transparent: true, opacity: 0.58 }), [0, 1.05, 0]);
        box(tank, 1.91, 0.13, 1.02, oak, [0, 0.42, 0]);
        box(tank, 1.97, 0.12, 1.07, oakLight, [0, 1.72, 0]);
        for (let fish = 0; fish < 3; fish++) {
          sphere(tank, 0.13, standard(["#dca76e", "#758b9a", "#d27b65"][fish], 0.35), [
            -0.45 + fish * 0.43, 0.98 + (fish % 2) * 0.25, 0.18
          ], [1.45, 0.73, 0.42], 12);
        }
        for (let plant = 0; plant < 3; plant++) {
          capsule(tank, 0.025, 0.42 + plant * 0.1, standard("#68835f", 0.88), [
            -0.52 + plant * 0.45, 0.72, -0.2
          ]);
        }
      }
    }

    addPotPlant(group, 6.35, 0.12, -3.4, 1.25, "#9d7058");
    addPotPlant(group, 7.3, 0.12, 4.55, 1.1, "#c38b63");
    addPotPlant(group, -7.6, 0.12, 4.45, 0.94, "#a37356");
    makePlayer(group, [-4.5, 0.06, 2.35]);
    setGroupVisibility(group, false);
    return group;
  }

  function buildProfile() {
    const group = new THREE.Group();
    group.name = "Your style · Portrait";
    scene.add(group);
    world.groups.profile = group;
    box(group, 16, 0.42, 13.5, standard("#927d63", 0.85), [0, -0.22, 0], { castShadow: false });
    box(group, 15.2, 0.09, 12.7, standard("#ad9371", 0.71, { map: woodMap }), [0, 0.02, 0], { castShadow: false });
    box(group, 15.5, 8.0, 0.34, plaster, [0, 3.98, -6.26]);
    box(group, 0.36, 7.6, 12.2, sageWall, [-7.54, 3.74, 0]);
    box(group, 0.36, 7.6, 12.2, sageWall, [7.54, 3.74, 0]);
    box(group, 15.2, 0.28, 12.4, ivory, [0, 7.74, 0]);
    const mirror = new THREE.Group();
    mirror.position.set(-3.3, 0, -5.82);
    group.add(mirror);
    box(mirror, 3.45, 5.15, 0.29, oak, [0, 2.82, 0]);
    box(mirror, 3.12, 4.8, 0.09, standard("#b2c7bf", 0.12, {
      metalness: 0.62, emissive: "#718d8a", emissiveIntensity: 0.24,
      envMapIntensity: 1.4
    }), [0, 2.82, 0.18]);
    box(mirror, 0.1, 4.6, 0.12, standard("#dfc59c", 0.48), [0, 2.82, 0.26]);
    const mirrorLight = new THREE.PointLight("#f4daba", 10, 4.5, 2);
    mirrorLight.position.set(1.9, 4.6, 0.45);
    mirror.add(mirrorLight);
    const vanity = new THREE.Group();
    vanity.position.set(-3.0, 0, -3.2);
    group.add(vanity);
    box(vanity, 3.85, 0.16, 0.8, oakLight, [0, 1.02, 0]);
    box(vanity, 3.53, 0.07, 0.69, standard("#e4d7c3", 0.38), [0, 1.13, 0]);
    for (const x of [-1.5, -0.6, 0.3, 1.15]) {
      box(vanity, 0.075, 0.9, 0.09, darkMetal, [x, 0.49, -0.15]);
    }
    for (let item = 0; item < 5; item++) {
      cylinder(vanity, 0.1, 0.11, 0.23, standard(["#d7a086", "#7d9071", "#d5be9a"][item % 3], 0.34, { metalness: 0.12 }), [
        -1.2 + item * 0.58, 1.28 + (item % 2) * 0.02, 0
      ], 16);
      sphere(vanity, 0.035, standard("#ede0c9", 0.45), [-1.2 + item * 0.58, 1.41 + (item % 2) * 0.02, 0], [1, 0.65, 1], 8);
    }
    addPotPlant(group, 5.75, 0.11, -4.65, 1.6, "#a9795b");
    addSofa(group, 4.0, -3.9, "#798574", -Math.PI / 2, 2.4);
    box(group, 1.48, 0.28, 1.44, standard("#ad8d68", 0.92), [3.7, 0.14, 0.2]);
    const profileLight = new THREE.PointLight("#f2d4b3", 35, 14, 1.65);
    profileLight.position.set(1.2, 6.2, 1.1);
    group.add(profileLight);
    for (let x = -5.8; x <= 5.9; x += 3.0) {
      sphere(group, 0.16, standard("#73846c", 0.5), [x, 7.2, -0.1], [1.7, 0.48, 1.7], 12);
      const glow = new THREE.PointLight("#f4dcbd", 4, 4, 2);
      glow.position.set(x, 7.04, -0.1);
      group.add(glow);
    }
    const portrait = makePlayer(group, [1.9, 0.07, -0.2]);
    portrait.root.position.set(1.9, 0.07, -0.2);
    addShadow(group, 1.9, -0.2, 1.4, 0.65);
    setGroupVisibility(group, false);
    return group;
  }

  function setGroupVisibility(group, visible) {
    group.visible = visible;
  }

  buildCity();
  buildRestaurant();
  buildShop();
  buildHome();
  buildProfile();

  const routeGeometry = new THREE.BufferGeometry();
  routeGeometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
  world.routeLine = new THREE.Line(
    routeGeometry,
    new THREE.LineBasicMaterial({ color: "#f0c98e", transparent: true, opacity: 0.88, depthWrite: false })
  );
  world.routeLine.renderOrder = 4;
  world.routeLine.frustumCulled = false;
  world.routeLine.visible = false;
  scene.add(world.routeLine);
  world.routeMarker = new THREE.Group();
  scene.add(world.routeMarker);
  const markerBase = cylinder(world.routeMarker, 0.49, 0.57, 0.035, standard("#deb16f", 0.52, {
    emissive: "#c38b4e", emissiveIntensity: 0.34
  }), [0, 0.08, 0], 24);
  markerBase.rotation.x = 0;
  const markerRing = addMesh(world.routeMarker, new THREE.TorusGeometry(0.57, 0.044, 8, 32), standard("#f2d19a", 0.36, {
    emissive: "#e5b97d", emissiveIntensity: 0.65
  }), [0, 0.17, 0], { rotation: [Math.PI / 2, 0, 0] });
  markerRing.rotation.x = Math.PI / 2;
  cylinder(world.routeMarker, 0.018, 0.024, 1.0, standard("#f0d7ae", 0.36, {
    emissive: "#e5b97d", emissiveIntensity: 0.45
  }), [0, 0.68, 0], 8);
  sphere(world.routeMarker, 0.12, standard("#ffedc8", 0.25, {
    emissive: "#f8d49a", emissiveIntensity: 1.15
  }), [0, 1.24, 0], [1, 1, 1], 12);
  const markerLabel = sign(world.routeMarker, "YOUR DESTINATION", [0, 1.66, 0], 1.64, 0.25, [0, 0, 0], {
    background: "#243b30", size: 39, emissive: true
  });
  markerLabel.renderOrder = 5;
  world.routeMarker.visible = false;

  const screenConfig = {
    city: {
      location: "OLIVE STREET",
      kicker: "A CITY WITH ROOM FOR YOU",
      title: 'Find your<br><em>own little place.</em>',
      description: "A fresh start on Olive Street. Say hello, find your people, and make something wonderful.",
      action: "FIND THE LITTLE OLIVE",
      hint: "Follow the marker · press E at the door.",
      panel: "YOUR LITTLE WORLD"
    },
    restaurant: {
      location: "THE LITTLE OLIVE",
      kicker: "A TABLE WITH YOUR NAME ON IT",
      title: 'Good food.<br><em>Good people.</em>',
      description: "A tiny corner restaurant with a very big heart. Your guests are only a short walk away.",
      action: "OPEN FOR THE DAY",
      hint: "Walk to the kitchen · meet every guest.",
      panel: "THE LITTLE OLIVE"
    },
    market: {
      location: "MEADOW MARKET",
      kicker: "GROWN CLOSE · PICKED TODAY",
      title: 'The good stuff<br><em>starts here.</em>',
      description: "Find the best of the neighborhood, stock the kitchen, and pick a little something just for you.",
      action: "SHOP THE MARKET",
      hint: "Everything here has a neighbor behind it.",
      panel: "A THOUGHTFUL LITTLE SHOP"
    },
    home: {
      location: "YOUR PLACE ON OLIVE STREET",
      kicker: "FIRST KEYS · NEW MEMORIES",
      title: 'A little place<br><em>to come home to.</em>',
      description: "Your first apartment comes with the neighborhood. Make it feel like yours, one good find at a time.",
      action: "MAKE IT YOURS",
      hint: "Furniture from shops around the block.",
      panel: "HOME, SO FAR"
    },
    profile: {
      location: "YOUR NEIGHBORHOOD STORY",
      kicker: "THE BEST PART IS BEING YOU",
      title: 'Your story,<br><em>your own way.</em>',
      description: "Choose the look, bring your whole self, and meet the neighbors who'll remember your name.",
      action: "SAVE YOUR LOOK",
      hint: "Good style, good food, good people.",
      panel: "YOUR PROFILE"
    }
  };

  const placeData = [
    { title: "The Little Olive", subtitle: "A SUNNY TABLE · YOUR PLACE", icon: "♨", location: "restaurant" },
    { title: "Meadow Market", subtitle: "LOCAL GROWERS · PANTRY", icon: "❋", location: "market" },
    { title: "Paper & Steam", subtitle: "COFFEE · BOOKS · CORNER CAFE", icon: "☕", location: "cafe" },
    { title: "June Flowers", subtitle: "A LITTLE SOMETHING LOVELY", icon: "✿", location: "boutique" },
    { title: "Your place", subtitle: "YOUR FIRST SET OF KEYS", icon: "⌂", location: "home" },
    { title: "Fern & Folio", subtitle: "BOOKSHOP · A QUIET CORNER", icon: "▤", location: "bookshop" },
    { title: "Moonbeam Cinema", subtitle: "MOVIES · A NEIGHBORHOOD NIGHT OUT", icon: "▣", location: "cinema" },
    { title: "Willow Park", subtitle: "GREEN SPACE · TAKE A BREATHER", icon: "♧", location: "park" },
    { title: "Crescent Music House", subtitle: "RECORDS · LOCAL LIVE MUSIC", icon: "♫", location: "music" },
    { title: "Miller Street Bakery", subtitle: "WARM BREAD · FRESH FROM THE OVEN", icon: "♨", location: "bakery" }
  ];

  let activeScreen = "city";
  let serviceOpen = false;
  let shiftOrders = [];
  let toastTimer = 0;
  let touchMovePointer = null;
  let activeOutfit = state.outfit;
  let panelOpen = false;
  let marketTab = state.marketTab || "ingredients";
  const mobileLook = new THREE.Vector2();

  function toast(message) {
    const element = $("toast");
    element.textContent = message;
    element.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => element.classList.remove("visible"), 2500);
  }

  function setMoveTarget(position, label, destination = null) {
    world.moveTarget = position.clone();
    world.moveLabel = label;
    world.destinationPlace = destination;
    $("destination-label").textContent = label.toUpperCase();
    $("destination-chip").classList.remove("hidden");
    world.routeMarker.visible = true;
    world.routeLine.visible = true;
  }

  function clearMoveTarget() {
    world.moveTarget = null;
    world.moveLabel = "";
    $("destination-chip").classList.add("hidden");
    if (world.routeMarker) world.routeMarker.visible = false;
    if (world.routeLine) world.routeLine.visible = false;
  }

  function setActiveScene(screen) {
    if (!screenConfig[screen]) return;
    if (activeScreen === "restaurant" && screen !== "restaurant") {
      world.pendingCook = null;
      world.cookingOrder = null;
      world.cookUntil = 0;
    }
    clearMoveTarget();
    world.destinationPlace = null;
    if (screen !== "city") world.nearbyPlace = null;
    activeScreen = screen;
    const defaultYaw = { city: 0.42, restaurant: 0.24, market: 0.2, home: 0.26, profile: 0 }[screen] || 0;
    world.cameraYaw = world.cameraYawByScreen[screen] ?? defaultYaw;
    Object.entries(world.groups).forEach(([name, group]) => { group.visible = name === screen; });
    world.player = world.players[screen];
    scene.background.set(screen === "city" ? "#b9cbc3" : screen === "restaurant" ? "#788774" : screen === "market" ? "#9ba891" : screen === "home" ? "#a9a995" : "#a2b7ad");
    scene.fog.color.set(screen === "city" ? "#bbc9bf" : screen === "restaurant" ? "#87927c" : "#aeb9a6");
    scene.fog.density = screen === "city" ? 0.012 : 0.014;
    world.npcActors.forEach((actor) => {
      if (actor.root) {
        const ownerScreen = Object.keys(world.groups).find((key) => world.groups[key] === actor.root.parent);
        actor.root.visible = ownerScreen === screen;
      }
    });
    const config = screenConfig[screen];
    $("location-label").textContent = config.location;
    $("screen-kicker").textContent = config.kicker;
    $("screen-title").innerHTML = config.title;
    $("screen-description").textContent = config.description;
    $("primary-action-label").textContent = config.action;
    $("primary-hint").textContent = config.hint;
    $("panel-eyebrow").textContent = config.panel;
    document.querySelectorAll(".nav-button").forEach((button) => {
      button.classList.toggle("active", button.dataset.screen === screen);
    });

    $("scene-copy").classList.toggle("inactive", panelOpen || (screen === "restaurant" && serviceOpen));
    $("world-panel").classList.toggle("hidden", screen === "market" || screen === "home" || screen === "profile");
    $("shift-card").classList.toggle("hidden", screen !== "restaurant" || !serviceOpen);
    $("market-drawer").classList.toggle("hidden", screen !== "market" || !panelOpen);
    $("home-drawer").classList.toggle("hidden", screen !== "home" || !panelOpen);
    $("profile-drawer").classList.toggle("hidden", screen !== "profile" || !panelOpen);
    $("interaction-card").classList.toggle("hidden",
      (screen !== "restaurant" || !serviceOpen) && !(screen === "city" && world.nearbyPlace));

    $("panel-title").textContent = screen === "restaurant" ? "The lunchtime rush" :
      screen === "home" ? "Home, so far" : screen === "profile" ? "Your little story" : "Today, so far";
    $("panel-section-title").textContent = screen === "restaurant" ? "TODAY'S SERVICE" :
      screen === "home" ? "YOUR OWN FOUR WALLS" : screen === "profile" ? "A LITTLE ABOUT YOU" : "A LITTLE GOAL";

    if (screen === "market") showMarket();
    if (screen === "home") showHome();
    if (screen === "profile") showProfile();
    if (screen === "restaurant") refreshShiftPanel();
    updateDashboard();
  }

  function updateDashboard() {
    const weekdays = ["TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY", "MONDAY"];
    $("day-label").textContent = `${weekdays[(state.day - 1) % weekdays.length]} · DAY ${String(state.day).padStart(2, "0")}`;
    $("player-name-top").textContent = state.name.toUpperCase();
    const onlineBalance = window.LittleOliveCurrency?.isSignedIn()
      ? window.LittleOliveCurrency.getBalance()
      : 0;
    const displayedBalance = (BigInt(Math.max(0, Math.trunc(state.cash))) + BigInt(onlineBalance))
      .toLocaleString("en-US");
    $("wallet-total").textContent = displayedBalance;
    $("phone-player-name").textContent = state.name;
    $("phone-avatar").textContent = state.name.slice(0, 1).toUpperCase() || "N";
    $("phone-cash").textContent = displayedBalance;
    $("phone-notice").classList.toggle("hidden", !serviceOpen);
    $("panel-day").textContent = String(state.day).padStart(2, "0");
    $("panel-reward").textContent = serviceOpen
      ? `${shiftOrders.filter((order) => order.served).length}/${shiftOrders.length} SERVED`
      : "+25 ✦";
    $("quest-title").textContent = serviceOpen
      ? "Give every guest a lovely visit"
      : state.guestsToday >= 3
        ? "Three lovely meals. Daily goal complete."
        : `Serve ${3 - Math.min(3, state.guestsToday)} more lovely meals`;
    $("quest-note").textContent = state.guestsToday >= 3
      ? "Daily goal complete. Your neighbors loved it."
      : "Good food has a way of bringing people together.";
    $("quest-progress").style.width = `${Math.min(100, state.guestsToday / 3 * 100)}%`;
    $("quest-count").textContent = `${Math.min(3, state.guestsToday)} of 3`;
    $("quest-status").textContent = state.guestsToday >= 3 ? "GOAL COMPLETE" : "YOUR NEXT LITTLE WIN";
    $("quick-stats").innerHTML = `
      <div class="quick-stat"><strong>${state.guestsToday}</strong><small>GUESTS TODAY</small></div>
      <div class="quick-stat"><strong>${state.mealsServed}</strong><small>MEALS MADE</small></div>
      <div class="quick-stat"><strong>${Math.min(5, 1 + Math.floor(state.reputation / 6))}.0</strong><small>LOVE FROM LOCALS</small></div>`;
    $("restaurant-alert").classList.toggle("visible", serviceOpen && shiftOrders.some((order) => !order.served));
    $("home-item-count").textContent = `${state.homeItems.length} PERSONAL ${state.homeItems.length === 1 ? "TOUCH" : "TOUCHES"}`;
  }

  function renderPlaces() {
    $("phone-places-list").innerHTML = placeData.map((place) => `
      <button class="place-button" type="button" data-location="${hex(place.location)}">
        <span class="place-icon">${place.icon}</span>
        <span><span class="place-name">${hex(place.title)}</span><span class="place-type">${hex(place.subtitle)}</span></span>
        <span class="place-action">›</span>
      </button>`).join("");
    $("phone-places-list").querySelectorAll("[data-location]").forEach((button) => {
      button.addEventListener("click", () => {
        const destination = world.cityDoors[button.dataset.location];
        if (!destination) return;
        closePhone();
        if (activeScreen !== "city") setActiveScene("city");
        world.destinationPlace = destination;
        setMoveTarget(destination.position, destination.name, destination);
        toast(`Let's find ${destination.name.toLowerCase()}.`);
      });
    });
  }

  function startShift() {
    if (serviceOpen) {
      toast("Your restaurant is already open for the day.");
      return;
    }
    const available = recipes.filter((recipe) => Object.entries(recipe.needs).every(([ingredient, quantity]) => state.stock[ingredient] >= quantity));
    if (!available.length) {
      toast("The pantry's low. Visit MARKET when you're ready to restock.");
      return;
    }
    serviceOpen = true;
    state.guestsToday = 0;
    shiftOrders = Array.from({ length: Math.min(5, available.length + 1) }, (_, index) => {
      const person = guests[(state.mealsServed + index + Math.floor(Math.random() * guests.length)) % guests.length];
      const recipe = available[Math.floor(Math.random() * available.length)];
      const seat = world.seats[index % world.seats.length].clone();
      const spawn = new THREE.Vector3(0.35, 0.065, 5.75);
      const actor = makeAvatar(world.groups.restaurant, {
        x: spawn.x,
        y: spawn.y,
        z: spawn.z,
        skin: person.skin,
        hair: person.hair,
        shirt: person.shirt,
        apron: ["#e8dfcb", "#758a70", "#b98568"][index % 3],
        hairStyle: index % 3 === 0 ? "curls" : index % 3 === 1 ? "short" : "bun",
        scale: 0.88,
        name: person.name
      });
      addAvatarName(world.groups.restaurant, actor, person.name);
      actor.root.userData.guestActor = true;
      actor.root.userData.walking = true;
      actor.root.userData.waiting = false;
      actor.root.userData.orderRef = { person, recipe, seat, spawn, arrivedAt: performance.now() + 700 + index * 800, served: false };
      actor.root.position.copy(spawn);
      addShadow(world.groups.restaurant, spawn.x, spawn.z, 0.78, 0.38);
      world.visualGuests.push(actor);
      return { person, recipe, actor, served: false, seatIndex: index };
    });
    shiftOrders.forEach((order) => order.actor.root.userData.orderRef.guest = order);
    save();
    setActiveScene("restaurant");
    refreshShiftPanel();
    $("scene-copy").classList.add("inactive");
    toast("The doors are open. Your neighbors are walking over.");
  }

  function refreshShiftPanel() {
    $("shift-card").classList.toggle("hidden", activeScreen !== "restaurant" || !serviceOpen);
    $("scene-copy").classList.toggle("inactive", panelOpen || (activeScreen === "restaurant" && serviceOpen));
    $("interaction-card").classList.toggle("hidden", activeScreen !== "restaurant" || !serviceOpen);
    const remaining = shiftOrders.filter((order) => !order.served);
    $("shift-description").textContent = remaining.length
      ? `${remaining.length} neighbor${remaining.length === 1 ? "" : "s"} at the tables · your stove is ready.`
      : "Every guest went home smiling. That was a lovely little shift.";
    $("shift-title").textContent = remaining.length ? "A table full of stories." : "Everyone went home happy.";
    $("close-shift").textContent = remaining.length ? "CLOSE UP EARLY" : "FINISH A LOVELY DAY";
    $("orders-list").innerHTML = remaining.length ? remaining.map((order, index) => `
      <div class="order-row">
        <span class="order-face" style="color:${hex(order.person.shirt)}">${hex(order.person.face)}</span>
        <span class="order-info"><strong>${hex(order.person.name)} <span class="guest-mood">${order.actor.root.userData.waiting ? "· at their table" : "· walking in"}</span></strong><small>${hex(order.recipe.name)} · ${hex(order.person.note)}</small></span>
        <button class="serve-order" data-order="${index}" type="button" ${!order.actor.root.userData.waiting || world.pendingCook || world.cookUntil > performance.now() ? "disabled" : ""}>${order.actor.root.userData.waiting ? "COOK & SERVE" : "ON THE WAY"}</button>
      </div>`).join("") : '<div class="inventory-empty">Five happy neighbors. And one very lovely day.</div>';
    $("orders-list").querySelectorAll(".serve-order:not(:disabled)").forEach((button) => {
      button.addEventListener("click", () => cookForOrder(remaining[Number(button.dataset.order)]));
    });
    updateDashboard();
  }

  function cookForOrder(order) {
    if (!serviceOpen || !order || order.served || world.pendingCook || world.cookUntil > performance.now()) return;
    const available = Object.entries(order.recipe.needs).every(([ingredient, quantity]) => state.stock[ingredient] >= quantity);
    if (!available) {
      toast("That ingredient's running low. Visit MARKET when you're ready to restock.");
      return;
    }
    world.pendingCook = order;
    setMoveTarget(world.cookingStation, "The kitchen stove");
    toast(`Heading to the stove to cook for ${order.person.name}…`);
    refreshShiftPanel();
  }

  function beginCooking(order) {
    if (!order || order.served || world.cookUntil > performance.now()) return;
    world.pendingCook = null;
    world.cookingOrder = order;
    world.cookUntil = performance.now() + 2450;
    world.player.root.rotation.y = Math.PI;
    order.actor.root.userData.waiting = true;
    toast(`Cooking ${order.recipe.name.toLowerCase()} for ${order.person.name}…`);
    refreshShiftPanel();
  }

  function finishCooking() {
    const order = world.cookingOrder;
    if (!order || order.served) {
      world.cookingOrder = null;
      return;
    }
    Object.entries(order.recipe.needs).forEach(([ingredient, quantity]) => {
      state.stock[ingredient] -= quantity;
    });
    order.served = true;
    order.actor.root.userData.walking = true;
    order.actor.root.userData.leaving = true;
    order.actor.root.userData.waiting = false;
    order.actor.root.userData.leaveTo = new THREE.Vector3(0.35, 0.06, 6.8);
    state.cash += getCurrentPrice(order.recipe);
    state.mealsServed += 1;
    state.reputation += 1;
    state.guestsToday += 1;
    world.cookingOrder = null;
    save();
    if (state.guestsToday === 3) {
      state.cash += 25;
      toast(`${order.person.name} loved dinner. Daily goal complete · +25 ✦`);
    } else {
      toast(`${order.person.name} loved dinner. +${getCurrentPrice(order.recipe)} ✦ · little kindness, lots of love.`);
    }
    refreshShiftPanel();
    updateDashboard();
    showMarket();
  }

  function closeShift() {
    if (!serviceOpen) return;
    const remaining = shiftOrders.filter((order) => !order.served);
    remaining.forEach((order) => {
      order.actor.root.userData.leaving = true;
      order.actor.root.userData.walking = true;
      order.actor.root.userData.leaveTo = new THREE.Vector3(0.4, 0.06, 6.5);
    });
    if (world.cookingOrder) {
      world.cookingOrder = null;
      world.cookUntil = 0;
    }
    world.pendingCook = null;
    clearMoveTarget();
    const completed = shiftOrders.filter((order) => order.served).length;
    serviceOpen = false;
    state.day += 1;
    state.guestsToday = completed;
    shiftOrders = [];
    state.cash += completed * 2;
    save();
    refreshShiftPanel();
    setTimeout(() => {
      world.visualGuests.forEach((actor) => {
        if (actor.root.userData.leaving) {
          world.groups.restaurant.remove(actor.root);
          world.visualGuests = world.visualGuests.filter((item) => item !== actor);
        }
      });
    }, 2600);
    updateDashboard();
    toast(remaining.length
      ? `Day complete. ${completed} guests served, and everyone is headed home.`
      : `A beautiful shift. ${completed} meals shared · +${completed * 2} ✦ neighborhood tip.`);
  }

  function getCurrentPrice(recipe) {
    const mode = state.recipePrice[recipe.id] || "fair";
    return mode === "friendly" ? Math.round(recipe.price * 0.85) : mode === "signature" ? Math.round(recipe.price * 1.25) : recipe.price;
  }

  function canAfford(price) {
    const wallet = window.LittleOliveCurrency;
    return (wallet?.isSignedIn() && wallet.getBalance() >= price) || state.cash >= price;
  }

  async function purchaseWithCurrency(price, itemId) {
    if (price <= 0) return true;
    const wallet = window.LittleOliveCurrency;
    if (wallet?.isSignedIn() && wallet.getBalance() >= price) {
      try {
        await wallet.spend(price, itemId);
        return true;
      } catch (error) {
        toast(error.message || "The Sparks payment couldn't be completed. Please try again.");
        return false;
      }
    }
    if (state.cash < price) {
      toast("Not quite enough in the wallet yet. Cook another lovely meal.");
      return false;
    }
    state.cash -= price;
    save();
    updateDashboard();
    return true;
  }

  function showMarket() {
    $("market-tabs-list")?.remove();
    $("market-items").innerHTML = "";
    document.querySelectorAll(".market-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.marketTab === marketTab));
    if (marketTab === "wardrobe") {
      $("market-items").innerHTML = outfits.map((outfit) => {
        const owned = state.ownedOutfits.includes(outfit.id);
        return `<div class="market-item">
          <span class="item-emoji">${outfit.icon}</span>
          <span class="item-copy"><strong>${hex(outfit.name)}</strong><small>${owned ? state.outfit === outfit.id ? "THE LOOK YOU'RE WEARING" : "IN YOUR WARDROBE" : `${hex(outfit.silhouette || outfit.style || "A ONE-OF-A-KIND OUTFIT")}`}</small></span>
          <button class="item-buy outfit-buy" type="button" data-outfit="${outfit.id}" ${owned ? "" : !canAfford(outfit.price) ? "disabled" : ""}>${owned ? state.outfit === outfit.id ? "WEARING" : "WEAR IT" : `${outfit.price} ✦`}</button>
        </div>`;
      }).join("");
      $("market-items").querySelectorAll(".outfit-buy").forEach((button) => {
        button.addEventListener("click", async () => {
          const outfit = outfits.find((item) => item.id === button.dataset.outfit);
          if (!outfit) return;
          if (!state.ownedOutfits.includes(outfit.id)) {
            button.disabled = true;
            if (!await purchaseWithCurrency(outfit.price, `outfit:${outfit.id}`)) {
              button.disabled = false;
              return;
            }
            state.ownedOutfits.push(outfit.id);
          }
          state.outfit = outfit.id;
          state.avatarVersion = (state.avatarVersion || 0) + 1;
          save();
          rebuildPlayer();
          showMarket();
          updateDashboard();
          toast(`A perfect new look. ${outfit.name}.`);
        });
      });
      return;
    }
    if (marketTab === "shoes" || marketTab === "accessories") {
      const isShoe = marketTab === "shoes";
      const items = isShoe ? shoeCatalog : accessoryCatalog;
      const ownedItems = isShoe ? state.ownedShoes : state.ownedAccessories;
      const selectedId = isShoe ? state.shoe : state.accessory;
      const noneItem = { id: "none", name: "No accessory", style: "none", icon: "○", color: "#ffffff", price: 0 };
      $("market-items").innerHTML = (isShoe ? items : [noneItem, ...items]).map((item) => {
        const owned = ownedItems.includes(item.id);
        const wearing = selectedId === item.id;
        const description = isShoe ? `SHOE STYLE · ${item.style}` : `ACCESSORY · ${item.style}`;
        return `<div class="market-item">
          <span class="item-emoji">${item.icon}</span>
          <span class="item-copy"><strong>${hex(item.name)}</strong><small>${wearing ? "YOU'RE WEARING THIS" : owned ? "IN YOUR COLLECTION" : description}</small></span>
          <button class="item-buy wearable-buy" type="button" data-wearable="${item.id}" ${owned ? "" : !canAfford(item.price) ? "disabled" : ""}>${owned ? wearing ? "WEARING" : "WEAR IT" : item.price ? `${item.price} ✦` : "FREE"}</button>
        </div>`;
      }).join("");
      $("market-items").querySelectorAll(".wearable-buy").forEach((button) => {
        button.addEventListener("click", async () => {
          const item = items.find((entry) => entry.id === button.dataset.wearable) ||
            (button.dataset.wearable === "none" ? noneItem : null);
          if (!item) return;
          if (!ownedItems.includes(item.id)) {
            button.disabled = true;
            if (!await purchaseWithCurrency(item.price, `${isShoe ? "shoe" : "accessory"}:${item.id}`)) {
              button.disabled = false;
              return;
            }
            ownedItems.push(item.id);
          }
          if (isShoe) state.shoe = item.id;
          else state.accessory = item.id;
          save();
          rebuildPlayer();
          showMarket();
          updateDashboard();
          toast(isShoe ? `${item.name}. Ready for a little walk.` : item.id === "none" ? "A fresh face. Your accessory is put away." : `${item.name}. A lovely finishing touch.`);
        });
      });
      return;
    }
    for (const item of ingredients) {
      const card = document.createElement("div");
      card.className = "market-item";
      const emoji = document.createElement("span");
      emoji.className = "item-emoji";
      emoji.textContent = item.icon;
      const text = document.createElement("span");
      text.className = "item-copy";
      const title = document.createElement("strong");
      title.textContent = item.name;
      const detail = document.createElement("small");
      detail.textContent = `${item.source} · ${state.stock[item.id]} IN YOUR PANTRY`;
      const buy = document.createElement("button");
      buy.className = "item-buy";
      buy.type = "button";
      buy.textContent = `+${item.amount} · ${item.price} ✦`;
      buy.disabled = !canAfford(item.price);
      buy.addEventListener("click", async () => {
        buy.disabled = true;
        if (!await purchaseWithCurrency(item.price, `ingredient:${item.id}`)) {
          buy.disabled = false;
          return;
        }
        state.stock[item.id] += item.amount;
        save();
        showMarket();
        updateDashboard();
        toast(`${item.name} added to your pantry. The farm says hello.`);
      });
      text.append(title, detail);
      card.append(emoji, text, buy);
      $("market-items").append(card);
    }
    const footer = document.createElement("div");
    footer.className = "market-footer";
    footer.innerHTML = "<span>FREESIDE FARM · NEIGHBORHOOD GROWN</span><strong>ALWAYS FRESH</strong>";
    $("market-items").append(footer);
  }

  function showHome() {
    const added = state.homeItems.length;
    $("home-item-count").textContent = `${added} PERSONAL ${added === 1 ? "TOUCH" : "TOUCHES"}`;
    const preview = document.querySelector(".home-preview");
    preview.innerHTML = added
      ? `<span><strong>Starting to feel like you.</strong><small>${added} lovely ${added === 1 ? "piece" : "pieces"} · room to keep making it yours</small></span>`
      : "<span><strong>A front door with your name on it.</strong><small>A little light · a sunny window · your story starts here</small></span>";
    $("home-items").innerHTML = furniture.map((item) => {
      const owned = state.homeItems.includes(item.id);
      return `<div class="home-item"><span class="item-emoji">${item.icon}</span><span class="item-copy"><strong>${hex(item.name)}</strong><small>${hex(item.subtitle)}</small></span><button class="item-buy home-buy" data-item="${item.id}" type="button" ${owned || !canAfford(item.price) ? "disabled" : ""}>${owned ? "IN YOUR HOME" : `${item.price} ✦`}</button></div>`;
    }).join("");
    $("home-items").querySelectorAll(".home-buy").forEach((button) => {
      button.addEventListener("click", async () => {
        const item = furniture.find((asset) => asset.id === button.dataset.item);
        if (!item || state.homeItems.includes(item.id)) return;
        button.disabled = true;
        if (!await purchaseWithCurrency(item.price, `furniture:${item.id}`)) {
          button.disabled = false;
          return;
        }
        state.homeItems.push(item.id);
        save();
        buildHomeWithNewFurniture();
        showHome();
        updateDashboard();
        toast(`${item.name}. A little more you, every day.`);
      });
    });
  }

  window.addEventListener("little-olive:currency-balance", () => {
    updateDashboard();
    if (activeScreen === "market") showMarket();
    if (activeScreen === "home") showHome();
  });

  function showProfile() {
    $("player-name").value = state.name;
    $("large-profile-avatar").textContent = state.name.slice(0, 1).toUpperCase() || "✿";
    $("look-options").innerHTML = skinPalette.map((skin, index) => `
      <button class="look-option ${state.skinTone === index ? "selected" : ""}" type="button" data-skin="${index}" aria-label="Choose skin appearance ${index + 1}" title="Choose your look">
        <span style="display:block;width:21px;height:24px;border-radius:49% 49% 44% 44%;background:${skin};box-shadow:inset 0 0 0 2px #ffffff38"></span>
        <span>LOOK ${index + 1}</span>
      </button>`).join("");
    $("look-options").querySelectorAll("[data-skin]").forEach((button) => {
      button.addEventListener("click", () => {
        state.skinTone = Number(button.dataset.skin);
        $("look-options").querySelectorAll(".look-option").forEach((option) => option.classList.toggle("selected", option === button));
        $("large-profile-avatar").style.background = `linear-gradient(145deg,${skinPalette[state.skinTone]},#a4ae85)`;
        save();
        rebuildPlayer();
      });
    });
    const faceSelect = $("face-shape-select");
    const hairSelect = $("hair-style-select");
    const hairColorSelect = $("hair-color-select");
    faceSelect.innerHTML = faceShapes.map((shape) => `<option value="${shape.id}">${shape.name}</option>`).join("");
    hairSelect.innerHTML = hairStyles.map((style) => `<option value="${style.id}">${style.name}</option>`).join("");
    hairColorSelect.innerHTML = hairPalette.map((color, index) => `<option value="${color}">Hair color ${index + 1}</option>`).join("");
    faceSelect.value = faceShapes.some((shape) => shape.id === state.faceShape) ? state.faceShape : "soft";
    hairSelect.value = hairStyles.some((style) => style.id === state.hairStyle) ? state.hairStyle : "bun";
    hairColorSelect.value = hairPalette.includes(state.hairColor) ? state.hairColor : hairPalette[0];
    faceSelect.onchange = () => {
      state.faceShape = faceSelect.value;
      save();
      rebuildPlayer();
    };
    hairSelect.onchange = () => {
      state.hairStyle = hairSelect.value;
      save();
      rebuildPlayer();
    };
    hairColorSelect.onchange = () => {
      state.hairColor = hairColorSelect.value;
      save();
      rebuildPlayer();
    };

    const inventory = [
      ...state.ownedOutfits.map((id) => {
        const outfit = outfitById(id);
        return { name: outfit.name, icon: outfit.icon, detail: state.outfit === id ? "CURRENTLY WEARING" : "IN YOUR WARDROBE" };
      }),
      ...state.ownedShoes.map((id) => {
        const shoe = shoeById(id);
        return { name: shoe.name, icon: shoe.icon, detail: state.shoe === id ? "ON YOUR FEET" : "IN YOUR SHOE RACK" };
      }),
      ...state.ownedAccessories.filter((id) => id !== "none").map((id) => {
        const accessory = accessoryById(id);
        return { name: accessory?.name || "Accessory", icon: accessory?.icon || "✦", detail: state.accessory === id ? "YOU'RE WEARING THIS" : "IN YOUR COLLECTION" };
      }),
      ...state.homeItems.map((id) => {
        const item = furniture.find((entry) => entry.id === id);
        return item ? { name: item.name, icon: item.icon, detail: "AT HOME · LOVING IT" } : null;
      }).filter(Boolean)
    ];
    $("inventory-items").innerHTML = inventory.length
      ? inventory.map((item) => `<div class="inventory-item"><span class="item-emoji">${item.icon}</span><span class="item-copy"><strong>${hex(item.name)}</strong><small>${hex(item.detail)}</small></span></div>`).join("")
      : '<div class="inventory-empty">Your story is just beginning. Your first outfit is already yours.</div>';
  }

  function rebuildPlayer() {
    const previousPosition = world.player ? world.player.root.position.clone() : new THREE.Vector3(0, 0.07, 0);
    const old = world.player;
    const parent = old ? old.root.parent : world.groups[activeScreen];
    if (old) parent.remove(old.root);
    world.player = makePlayer(parent, [previousPosition.x, previousPosition.y, previousPosition.z]);
    if (old?.root.userData.shadow) parent.remove(old.root.userData.shadow);
  }

  function buildHomeWithNewFurniture() {
    const previousPosition = world.players.home?.root.position.clone();
    const previousRotation = world.players.home?.root.rotation.y || 0;
    if (world.groups.home) scene.remove(world.groups.home);
    const actors = world.npcActors.filter((actor) => actor.root && actor.root.parent === world.groups.home);
    world.npcActors = world.npcActors.filter((actor) => !actors.includes(actor));
    world.groups.home = null;
    buildHome();
    if (previousPosition && world.players.home) {
      world.players.home.root.position.copy(previousPosition);
      world.players.home.root.rotation.y = previousRotation;
    }
    if (activeScreen === "home") world.player = world.players.home;
    world.groups.home.visible = activeScreen === "home";
  }

  function renderPanel() {
    $("phone-places-list").querySelectorAll("[data-location]").forEach((button) => {
      button.classList.toggle("selected", button.dataset.location === world.nearbyPlace?.id);
    });
  }

  function updateCamera(delta) {
    if (!world.player) return;
    const screen = activeScreen;
    const playerPosition = world.player.root.position;
    const offset = screen === "city"
      ? new THREE.Vector3(Math.sin(world.cameraYaw) * 13.5, 10.2, Math.cos(world.cameraYaw) * 17.5)
      : screen === "restaurant"
        ? new THREE.Vector3(Math.sin(world.cameraYaw) * 11.7, 8.8, Math.cos(world.cameraYaw) * 14.0)
        : screen === "market"
          ? new THREE.Vector3(10.3, 8.5, 12.0)
          : screen === "home"
            ? new THREE.Vector3(10.9, 8.5, 13.0)
            : new THREE.Vector3(7.4, 8.2, 13.4);
    const desiredPosition = playerPosition.clone().add(offset);
    const damping = 1 - Math.exp(-delta * 8.5);
    camera.position.lerp(desiredPosition, damping);
    const forward = new THREE.Vector3(-Math.sin(world.cameraYaw), 0, -Math.cos(world.cameraYaw));
    const lookTarget = playerPosition.clone().addScaledVector(forward, 2.65).add(new THREE.Vector3(0, 1.35, 0));
    if (screen !== "restaurant" && screen !== "city") {
      lookTarget.x += 0.65;
      lookTarget.z -= 0.7;
    }
    if (world.cameraLook.lengthSq() < 0.001) world.cameraLook.copy(lookTarget);
    world.cameraLook.lerp(lookTarget, 1 - Math.exp(-delta * 9.5));
    camera.lookAt(world.cameraLook);
  }

  function movePlayer(delta) {
    if (!world.player || ["profile"].includes(activeScreen)) return;
    const forward = new THREE.Vector3(-Math.sin(world.cameraYaw), 0, -Math.cos(world.cameraYaw));
    const right = new THREE.Vector3(Math.cos(world.cameraYaw), 0, -Math.sin(world.cameraYaw));
    let x = 0;
    let y = 0;
    if (world.keys.has("KeyW") || world.keys.has("ArrowUp")) y += 1;
    if (world.keys.has("KeyS") || world.keys.has("ArrowDown")) y -= 1;
    if (world.keys.has("KeyA") || world.keys.has("ArrowLeft")) x -= 1;
    if (world.keys.has("KeyD") || world.keys.has("ArrowRight")) x += 1;
    x += world.mobileStick.x;
    y += world.mobileStick.y;
    const move = right.multiplyScalar(x).add(forward.multiplyScalar(y));
    if (world.moveTarget) {
      const direction = world.moveTarget.clone().sub(world.player.root.position);
      direction.y = 0;
      if (direction.length() < 0.34) {
        if (world.destinationPlace) {
          world.nearbyPlace = world.destinationPlace;
          world.destinationPlace = null;
          $("interaction-label").textContent = `Enter ${world.nearbyPlace.name}`;
          $("interaction-card").classList.remove("hidden");
          toast(`You made it to ${world.nearbyPlace.name}. Press E when you're ready.`);
        }
        clearMoveTarget();
      }
      else move.copy(direction.normalize());
    }
    const isMoving = move.lengthSq() > 0.008;
    const shiftKey = world.keys.has("ShiftLeft") || world.keys.has("ShiftRight");
    world.running = shiftKey && isMoving;
    if (!isMoving) {
      if (activeScreen === "restaurant" && world.pendingCook &&
        world.player.root.position.distanceTo(world.cookingStation) < 1.15) {
        beginCooking(world.pendingCook);
      }
      if (activeScreen === "city" && world.nearbyPlace &&
        world.player.root.position.distanceTo(world.nearbyPlace.position) > 2.4) {
        world.nearbyPlace = null;
        $("interaction-card").classList.add("hidden");
      }
      world.player.legs.forEach(({ hip, shoulder = null }) => {
        hip.rotation.x = THREE.MathUtils.damp(hip.rotation.x, 0, 9, delta);
      });
      world.player.arms.forEach(({ shoulder, side }) => {
        const idleSwing = world.cookingOrder ? Math.sin(performance.now() * 0.017) * 0.34 * (side < 0 ? 1 : -1) : 0;
        shoulder.rotation.x = THREE.MathUtils.damp(shoulder.rotation.x, idleSwing, 9, delta);
      });
      return;
    }
    move.normalize();
    const speed = world.running ? 5.15 : 3.25;
    world.player.root.position.addScaledVector(move, speed * delta);
    const bounds = activeScreen === "city" ? 34 : activeScreen === "restaurant" ? 7.9 : 7.65;
    world.player.root.position.x = clamp(world.player.root.position.x, -bounds, bounds);
    world.player.root.position.z = clamp(world.player.root.position.z, activeScreen === "city" ? -18 : -5.6, activeScreen === "city" ? 18 : 5.6);
    const targetAngle = Math.atan2(move.x, move.z);
    world.player.root.rotation.y = THREE.MathUtils.damp(world.player.root.rotation.y, targetAngle, 11, delta);
    const gait = performance.now() * (world.running ? 0.015 : 0.011);
    world.player.legs.forEach(({ hip, knee, side }) => {
      hip.rotation.x = Math.sin(gait * 2 + side * Math.PI) * (world.running ? 0.57 : 0.34);
      knee.rotation.x = Math.max(0, Math.sin(gait * 2 + side * Math.PI + 0.35)) * 0.36;
    });
    world.player.arms.forEach(({ shoulder, elbow, side }) => {
      shoulder.rotation.x = Math.sin(gait * 2 + side * Math.PI + Math.PI) * (world.running ? 0.47 : 0.28);
      elbow.rotation.x = -0.14 + Math.max(0, Math.sin(gait * 2 + side * Math.PI)) * 0.25;
    });
    if (activeScreen === "restaurant" && world.pendingCook &&
      world.player.root.position.distanceTo(world.cookingStation) < 1.15) {
      beginCooking(world.pendingCook);
    }
  }

  function animateNPCs(delta, time) {
    world.npcActors.forEach((actor) => {
      const { root, legs, arms } = actor;
      if (!root || !root.visible) return;
      if (root.userData.pedestrian) {
        const origin = root.userData.walkOrigin;
        const phase = time * 0.26 + root.userData.walkOffset;
        const radius = root.userData.walkRadius;
        root.position.x = origin.x + Math.cos(phase) * radius;
        root.position.z = origin.z + Math.sin(phase * 0.7) * radius;
        root.rotation.y = Math.atan2(-Math.sin(phase), -Math.cos(phase * 0.7) * 0.7);
        legs.forEach(({ hip, knee, side }) => {
          hip.rotation.x = Math.sin(time * 3.6 + side * Math.PI + root.userData.walkOffset) * 0.24;
          knee.rotation.x = Math.max(0, Math.sin(time * 3.6 + side * Math.PI + root.userData.walkOffset + 0.5)) * 0.17;
        });
        arms.forEach(({ shoulder, side }) => { shoulder.rotation.x = Math.sin(time * 3.6 + side * Math.PI + root.userData.walkOffset + Math.PI) * 0.18; });
      }
    });

    world.visualGuests.forEach((actor) => {
      const root = actor.root;
      if (!root || !root.visible) return;
      const ref = root.userData.orderRef;
      const t = performance.now();
      if (world.cookingOrder && world.cookingOrder.actor === actor) {
        actor.arms.forEach(({ shoulder, elbow, side }) => {
          shoulder.rotation.x = THREE.MathUtils.damp(shoulder.rotation.x, side < 0 ? -0.6 : -0.92, 6, delta);
          shoulder.rotation.z = THREE.MathUtils.damp(shoulder.rotation.z, side < 0 ? -0.55 : 0.52, 6, delta);
          elbow.rotation.x = -0.5 + Math.sin(time * 8.2) * 0.29;
        });
      } else if (root.userData.walking && root.userData.arrivalTarget) {
        const to = root.userData.arrivalTarget;
        const direction = to.clone().sub(root.position);
        direction.y = 0;
        const distance = direction.length();
        if (distance < 0.14) {
          root.userData.walking = false;
          root.userData.waiting = true;
          root.position.copy(to);
          actor.legs.forEach(({ hip }) => { hip.rotation.x = 0; });
          actor.root.userData.walkPhase = Math.random() * 2;
          refreshShiftPanel();
        } else {
          const step = direction.normalize();
          root.position.addScaledVector(step, Math.min(distance, delta * 1.52));
          root.rotation.y = Math.atan2(step.x, step.z);
          const gait = time * 6 + (actor.root.userData.walkPhase || 0);
          actor.legs.forEach(({ hip, knee, side }) => {
            hip.rotation.x = Math.sin(gait + side * Math.PI) * 0.33;
            knee.rotation.x = Math.max(0, Math.sin(gait + side * Math.PI + 0.5)) * 0.18;
          });
          actor.arms.forEach(({ shoulder, side }) => { shoulder.rotation.x = Math.sin(gait + side * Math.PI + Math.PI) * 0.23; });
        }
      } else if (root.userData.walking && root.userData.leaving && root.userData.leaveTo) {
        const direction = root.userData.leaveTo.clone().sub(root.position);
        direction.y = 0;
        if (direction.length() < 0.22) {
          root.visible = false;
          return;
        }
        const step = direction.normalize();
        root.position.addScaledVector(step, delta * 1.75);
        root.rotation.y = Math.atan2(step.x, step.z);
        actor.legs.forEach(({ hip, side }) => { hip.rotation.x = Math.sin(time * 7 + side * Math.PI) * 0.36; });
      } else if (root.userData.waiting && !world.cookingOrder) {
        actor.legs.forEach(({ hip }) => { hip.rotation.x = 0; });
        actor.arms.forEach(({ shoulder, side }) => {
          const wave = root.userData.wave === actor;
          shoulder.rotation.x = THREE.MathUtils.damp(shoulder.rotation.x, wave ? -0.35 + Math.sin(time * 6) * 0.22 : 0, 5, delta);
          shoulder.rotation.z = THREE.MathUtils.damp(shoulder.rotation.z, wave && side > 0 ? 0.5 : 0, 5, delta);
        });
      }
    });
  }

  function maintainGuestWaypoints() {
    world.visualGuests.forEach((actor) => {
      const root = actor.root;
      const ref = root?.userData.orderRef;
      if (!root || !root.visible || !ref || root.userData.arrivalTarget) return;
      if (performance.now() < ref.arrivedAt) return;
      root.userData.arrivalTarget = ref.seat;
      root.userData.walking = true;
      const distance = Math.random() > 0.45 ? 1 : -1;
      ref.seat.x += distance * 0.14;
    });
  }

  function animateKitchen(time) {
    if (world.cookUntil > performance.now()) {
      world.player.avatar.rotation.y = Math.sin(time * 3) * 0.08;
      if (Math.random() > 0.75) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(random(0.055, 0.12), 8, 8),
          new THREE.MeshBasicMaterial({ color: "#eee8d8", transparent: true, opacity: 0.21, depthWrite: false })
        );
        puff.position.set(-7 + random(-0.2, 0.2), 1.76, -0.8 + random(-0.12, 0.12));
        puff.userData.velocity = random(0.32, 0.57);
        world.groups.restaurant.add(puff);
        world.steam.push(puff);
      }
    }
    if (world.cookUntil && world.cookUntil <= performance.now()) {
      world.cookUntil = 0;
      world.player.avatar.rotation.y = 0;
      finishCooking();
    }
    world.steam = world.steam.filter((puff) => {
      puff.position.y += puff.userData.velocity * 0.016;
      puff.material.opacity -= 0.0035;
      puff.scale.multiplyScalar(1.006);
      if (puff.material.opacity <= 0) {
        puff.parent.remove(puff);
        puff.geometry.dispose();
        puff.material.dispose();
        return false;
      }
      return true;
    });
  }

  function waveAtNeighbor() {
    const candidate = world.visualGuests.find((actor) => actor.root.visible && actor.root.userData.waiting && !actor.root.userData.leaving);
    if (!candidate) return toast("Walk over to a guest. It's always nice to say hello.");
    candidate.root.userData.wave = candidate;
    window.setTimeout(() => {
      if (candidate.root) candidate.root.userData.wave = null;
    }, 1150);
    const greeting = [
      `${candidate.nameTag} smiles and says hello.`, `${candidate.nameTag} asks how business is going.`,
      `${candidate.nameTag} says your kitchen smells wonderful.`
    ];
    toast(greeting[Math.floor(Math.random() * greeting.length)]);
  }

  function interact() {
    if (activeScreen === "restaurant" && serviceOpen) {
      const pending = shiftOrders.find((order) => order.actor.root.userData.waiting && !order.served);
      if (!pending) return toast("Guests are walking over. Take a little look around.");
      if (world.player.root.position.distanceTo(pending.actor.root.position) > 2.7) {
        setMoveTarget(pending.actor.root.position, `${pending.person.name}'s table`);
        toast(`Walking over to ${pending.person.name}'s table…`);
      } else {
        cookForOrder(pending);
      }
      return;
    }
    if (activeScreen === "restaurant" && !serviceOpen) {
      const distance = world.player.root.position.distanceTo(new THREE.Vector3(-7, 0, -0.8));
      if (distance > 4) {
        setMoveTarget(new THREE.Vector3(-7, 0.07, -0.8), "The kitchen stove");
        toast("Heading to the kitchen. The stove is warm.");
      } else {
        startShift();
      }
    } else if (activeScreen === "city") {
      const place = world.nearbyPlace;
      if (!place) return toast("Choose a place on the neighborhood list to see your way there.");
      world.nearbyPlace = null;
      if (place.screen === "city") {
        $("interaction-card").classList.add("hidden");
        state.visitedPlaces = Array.isArray(state.visitedPlaces) ? state.visitedPlaces : [];
        const firstVisit = !state.visitedPlaces.includes(place.id);
        if (firstVisit) {
          state.visitedPlaces.push(place.id);
          state.cash += 10;
          save();
          updateDashboard();
        }
        toast(`${place.description || `${place.name} is part of your neighborhood.`}${firstVisit ? " First visit · +10 ✦" : ""}`);
        return;
      }
      panelOpen = place.screen === "market" || place.screen === "home";
      setActiveScene(place.screen);
      toast(`Welcome to ${place.name}. Take a look around.`);
    } else if (activeScreen === "market") {
      toast("Take a look through today's fresh arrivals.");
    } else if (activeScreen === "home") {
      toast("Your front door. A new beginning.");
    }
  }

  function tryLocationByRaycast(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    world.pointer.set(x, y);
    world.raycaster.setFromCamera(world.pointer, camera);
    const interactable = world.clickTargets.filter((object) => object.parent && object.parent.visible);
    const hits = world.raycaster.intersectObjects(interactable, true);
    if (hits.length && activeScreen === "city") {
      const target = hits.find((hit) => hit.object.userData.interactive || hit.object.parent?.userData.locationId);
      const id = target?.object.userData.locationId || target?.object.parent?.userData.locationId;
      if (id) {
        const destination = world.cityDoors[id];
        if (destination) {
          world.destinationPlace = destination;
          setMoveTarget(destination.position, destination.name, destination);
          toast(`Let's find ${destination.name.toLowerCase()}. Press E when you arrive.`);
        }
        return true;
      }
    }
    if (activeScreen === "restaurant" && serviceOpen) {
      const customer = world.raycaster.intersectObjects(world.visualGuests.map((actor) => actor.root), true)
        .find((hit) => hit.object.userData && hit.object.parent?.userData?.guestActor || hit.object.parent?.parent?.userData?.guestActor);
      if (customer) {
        const actor = world.visualGuests.find((item) =>
          customer.object === item.root || item.root.getObjectById(customer.object.id));
        if (actor) {
          const order = shiftOrders.find((entry) => entry.actor === actor && !entry.served);
          if (order && actor.root.userData.waiting) cookForOrder(order);
        }
      }
    }
    return false;
  }

  function performPrimaryAction() {
    if (activeScreen === "city") {
      const destination = world.cityDoors.restaurant;
      world.destinationPlace = destination;
      setMoveTarget(destination.position, destination.name, destination);
      toast("Follow the gold marker. You decide when to go inside.");
    } else if (activeScreen === "restaurant") {
      if (serviceOpen) interact();
      else startShift();
    } else if (activeScreen === "market") {
      panelOpen = !panelOpen;
      $("market-drawer").classList.toggle("hidden", !panelOpen);
      $("scene-copy").classList.toggle("inactive", panelOpen);
      if (panelOpen) showMarket();
    } else if (activeScreen === "home") {
      panelOpen = !panelOpen;
      $("home-drawer").classList.toggle("hidden", !panelOpen);
      $("scene-copy").classList.toggle("inactive", panelOpen);
      if (panelOpen) showHome();
    } else if (activeScreen === "profile") {
      state.name = $("player-name").value.trim().slice(0, 20) || "New Owner";
      state.outfit = activeOutfit || state.outfit;
      save();
      rebuildPlayer();
      updateDashboard();
      toast("This is your story. Make it a good one.");
    }
  }

  function setPointerLook(engaged) {
    world.pointerLook = engaged;
    world.previousPointer = null;
  }

  renderer.domElement.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    world.previousPointer = { x: event.clientX, y: event.clientY, moved: false };
  });
  renderer.domElement.addEventListener("pointermove", (event) => {
    if (!world.previousPointer || !event.buttons) return;
    const dx = event.clientX - world.previousPointer.x;
    const dy = event.clientY - world.previousPointer.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) world.previousPointer.moved = true;
    world.cameraYaw += dx * 0.003;
    world.cameraYawByScreen[activeScreen] = world.cameraYaw;
    world.previousPointer.x = event.clientX;
    world.previousPointer.y = event.clientY;
    world.cameraPitch = clamp((world.cameraPitch || 0.48) + dy * 0.0014, 0.2, 0.8);
  });
  renderer.domElement.addEventListener("pointerup", (event) => {
    if (world.previousPointer && !world.previousPointer.moved) tryLocationByRaycast(event);
    world.previousPointer = null;
  });
  renderer.domElement.addEventListener("contextmenu", (event) => event.preventDefault());
  document.addEventListener("pointerlockchange", () => {
    $("interaction-card").classList.toggle("muted", document.pointerLockElement === renderer.domElement);
  });
  document.addEventListener("keydown", (event) => {
    if (event.target instanceof HTMLInputElement) return;
    if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight", "Space"].includes(event.code)) {
      event.preventDefault();
      world.keys.add(event.code);
    }
    if (event.code === "KeyE" || event.code === "Space") interact();
    if (event.code === "Digit1") setActiveScene("city");
    if (event.code === "Digit2") setActiveScene("restaurant");
    if (event.code === "Digit3") setActiveScene("market");
    if (event.code === "Digit4") setActiveScene("home");
    if (event.code === "Digit5") setActiveScene("profile");
    if (event.code === "Escape") {
      panelOpen = false;
      setActiveScene(activeScreen);
    }
  });
  document.addEventListener("keyup", (event) => world.keys.delete(event.code));
  window.addEventListener("blur", () => world.keys.clear());

  document.querySelectorAll("[data-screen]").forEach((button) => {
    button.addEventListener("click", () => {
      panelOpen = button.dataset.screen === "market" || button.dataset.screen === "home" || button.dataset.screen === "profile";
      setActiveScene(button.dataset.screen);
      renderPanel();
    });

    const phoneToggle = $("phone-toggle");
    const phonePanel = $("phone-panel");
    const phoneApps = phonePanel.querySelector(".phone-apps");
    const phoneInbox = $("phone-inbox");
    const phoneMap = $("phone-map");
    function closePhone() {
      phonePanel.classList.add("hidden");
      phoneToggle.setAttribute("aria-expanded", "false");
    }
    phoneToggle.addEventListener("click", () => {
      const opening = phonePanel.classList.contains("hidden");
      phonePanel.classList.toggle("hidden", !opening);
      phoneToggle.setAttribute("aria-expanded", String(opening));
    });
    $("phone-close").addEventListener("click", closePhone);
    document.querySelectorAll("[data-phone-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.dataset.phoneAction;
        if (action === "map") {
          phoneApps.classList.add("hidden");
          phoneInbox.classList.add("hidden");
          phoneMap.classList.remove("hidden");
          return;
        }
        if (action === "inbox") {
          phoneMap.classList.add("hidden");
          phoneApps.classList.add("hidden");
          phoneInbox.classList.remove("hidden");
          phoneInbox.querySelector("#phone-thread").classList.add("hidden");
          $("phone-inbox-list").classList.remove("hidden");
          window.dispatchEvent(new CustomEvent("little-olive:phone-inbox"));
          return;
        }
        closePhone();
        if (action === "neighbors") {
          $("open-social").click();
          return;
        }
        const target = action === "map" ? "city" :
          action === "style" ? "profile" : action;
        panelOpen = ["market", "home", "profile"].includes(target);
        setActiveScene(target);
        renderPanel();
        if (target === "market") showMarket();
        if (target === "home") showHome();
        if (target === "profile") showProfile();
      });
    });
    $("phone-map-back").addEventListener("click", () => {
      phoneMap.classList.add("hidden");
      phoneApps.classList.remove("hidden");
    });
    $("phone-inbox-back").addEventListener("click", () => {
      phoneInbox.classList.add("hidden");
      phoneApps.classList.remove("hidden");
    });
    $("phone-inbox-account").addEventListener("click", () => {
      closePhone();
      $("open-social").click();
    });
    $("phone-thread-back").addEventListener("click", () => {
      phoneInbox.querySelector("#phone-thread").classList.add("hidden");
      $("phone-inbox-list").classList.remove("hidden");
    });
  });

  $("primary-action").addEventListener("click", performPrimaryAction);
  $("close-shift").addEventListener("click", closeShift);
  $("cancel-destination").addEventListener("click", () => {
    world.pendingCook = null;
    world.destinationPlace = null;
    clearMoveTarget();
    refreshShiftPanel();
    toast("You're right where you are. Where to next?");
  });
  $("close-market").addEventListener("click", () => {
    panelOpen = false;
    $("market-drawer").classList.add("hidden");
    $("scene-copy").classList.remove("inactive");
  });
  $("close-home").addEventListener("click", () => {
    panelOpen = false;
    $("home-drawer").classList.add("hidden");
    $("scene-copy").classList.remove("inactive");
  });
  $("close-profile").addEventListener("click", () => {
    panelOpen = false;
    $("profile-drawer").classList.add("hidden");
    $("scene-copy").classList.remove("inactive");
  });
  document.querySelectorAll(".market-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      marketTab = tab.dataset.marketTab;
      state.marketTab = marketTab;
      save();
      showMarket();
    });
  });
  $("save-profile").addEventListener("click", () => {
    state.name = $("player-name").value.trim().slice(0, 20) || "New Owner";
    save();
    rebuildPlayer();
    showProfile();
    updateDashboard();
    toast(`A little more you, ${state.name}.`);
  });
  $("player-name").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      state.name = event.currentTarget.value.trim().slice(0, 20) || "New Owner";
      save();
      rebuildPlayer();
      updateDashboard();
      toast(`Good to meet you, ${state.name}.`);
      event.currentTarget.blur();
    }
  });
  const touchPad = document.createElement("div");
  touchPad.className = "touch-controls";
  touchPad.innerHTML = '<div class="touch-stick"><span></span></div><div class="touch-action-row"><button type="button" class="touch-run">RUN</button><button type="button" class="touch-use">COOK&nbsp; · &nbsp;TALK</button></div>';
  document.querySelector(".game-shell").append(touchPad);
  const stick = touchPad.querySelector(".touch-stick");
  const stickHandle = touchPad.querySelector(".touch-stick span");
  stick.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    touchMovePointer = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    moveStick(event);
  });
  stick.addEventListener("pointermove", (event) => {
    if (touchMovePointer === event.pointerId) moveStick(event);
  });
  const releaseStick = (event) => {
    if (touchMovePointer !== event.pointerId) return;
    touchMovePointer = null;
    world.mobileStick.set(0, 0);
    stickHandle.style.transform = "translate(0,0)";
  };
  stick.addEventListener("pointerup", releaseStick);
  stick.addEventListener("pointercancel", releaseStick);
  function moveStick(event) {
    const rect = stick.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width * 0.34);
    const dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height * 0.34);
    world.mobileStick.set(clamp(dx, -1, 1), clamp(-dy, -1, 1)).clampLength(0, 1);
    stickHandle.style.transform = `translate(${world.mobileStick.x * 27}px,${-world.mobileStick.y * 27}px)`;
  }
  let runPointer;
  const runButton = touchPad.querySelector(".touch-run");
  runButton.addEventListener("pointerdown", (event) => {
    runPointer = event.pointerId;
    world.keys.add("ShiftLeft");
    runButton.setPointerCapture(event.pointerId);
  });
  runButton.addEventListener("pointerup", (event) => {
    if (runPointer !== event.pointerId) return;
    world.keys.delete("ShiftLeft");
    runPointer = null;
  });
  runButton.addEventListener("pointercancel", (event) => {
    world.keys.delete("ShiftLeft");
    runPointer = null;
  });
  touchPad.querySelector(".touch-use").addEventListener("click", interact);
  $("interaction-card").addEventListener("click", interact);
  window.addEventListener("touchmove", (event) => event.preventDefault(), { passive: false });

  let cameraPitch = 0.48;
  function tick() {
    requestAnimationFrame(tick);
    const delta = Math.min(rendererClock.getDelta(), 0.04);
    const time = rendererClock.elapsedTime;
    movePlayer(delta);
    updateCamera(delta);
    if (world.moveTarget && world.player) {
      const start = world.player.root.position.clone();
      start.y = 0.2;
      const end = world.moveTarget.clone();
      end.y = 0.2;
      const positions = world.routeLine.geometry.attributes.position;
      positions.setXYZ(0, start.x, start.y, start.z);
      positions.setXYZ(1, end.x, end.y, end.z);
      positions.needsUpdate = true;
      world.routeMarker.position.copy(world.moveTarget);
      world.routeMarker.scale.setScalar(1 + Math.sin(time * 4.1) * 0.045);
      world.routeMarker.children[1].rotation.y = time * 0.9;
    }
    animateNPCs(delta, time);
    maintainGuestWaypoints();
    animateKitchen(time);
    if (world.player && activeScreen === "profile") {
      world.player.root.rotation.y = THREE.MathUtils.damp(world.player.root.rotation.y, 0.12, 1.5, delta);
      world.player.arms.forEach(({ shoulder, side }) => {
        shoulder.rotation.x = Math.sin(time * 1.15 + side * Math.PI) * 0.04;
      });
    }
    const cameraTarget = camera.position.clone();
    cameraTarget.y += (cameraPitch - 0.48) * 4;
    camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraTarget.y, 3.2, delta);
    renderer.render(scene, camera);
  }

  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 720 ? 1.25 : 1.65));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.fov = window.innerWidth < 720 ? 49 : 42;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  $("market-drawer").addEventListener("keydown", (event) => {
    if (event.key === "Escape") $("close-market").click();
  });
  $("player-name-top").addEventListener("click", () => {
    panelOpen = true;
    setActiveScene("profile");
  });

  renderPlaces();
  renderPanel();
  setActiveScene("city");
  updateDashboard();
  showMarket();
  showHome();
  showProfile();
  resize();
  requestAnimationFrame(() => {
    $("loading-screen").classList.add("ready");
    window.setTimeout(() => {
      $("loading-screen").classList.add("done");
      toast("Welcome to Olive Street. The neighborhood is so happy you're here.");
    }, 1150);
  });
  tick();
})();
