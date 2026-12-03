import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Start seeding MySQL database...");

  // 1. Spice Powders & Masalas
  await prisma.category.upsert({
    where: { slug: "spice-powders-masalas" },
    update: {},
    create: {
      name: "Spice Powders & Masalas",
      slug: "spice-powders-masalas",
      description: "കഴുകി ഉണക്കി പൊടിച്ച പൊടികളും മസാലകളും",
      products: {
        create: [
          {
            name: "Chilli Powder",
            malayalamName: "മുളകുപൊടി",
            slug: "chilli-powder",
            shortDescription: "Sun-dried and stone-ground Kerala red chilli powder.",
            description:
              "Premium roasted chilli powder made from handpicked red chillies, washed, sun-dried, and ground in small batches for authentic color and aroma.",
            ingredients: "100% Pure Dried Red Chillies",
            storageInstructions: "Store in a cool, dry airtight container away from direct sunlight.",
            variants: {
              create: [
                { name: "250g", weight: 250, unit: "g", sku: "SP-CHL-250", price: 120, stock: 50 },
                { name: "500g", weight: 500, unit: "g", sku: "SP-CHL-500", price: 220, stock: 40 },
              ],
            },
          },
          {
            name: "Coriander Powder",
            malayalamName: "മല്ലിപ്പൊടി",
            slug: "coriander-powder",
            shortDescription: "Freshly ground aromatic coriander powder.",
            description:
              "Freshly roasted and ground coriander seeds sourced from trusted farms, bringing rich traditional flavor to Kerala curries.",
            ingredients: "100% Pure Coriander Seeds",
            storageInstructions: "Store in an airtight container in a cool, dry place.",
            variants: {
              create: [
                { name: "250g", weight: 250, unit: "g", sku: "SP-COR-250", price: 90, stock: 60 },
                { name: "500g", weight: 500, unit: "g", sku: "SP-COR-500", price: 170, stock: 45 },
              ],
            },
          },
          {
            name: "Chicken Masala",
            malayalamName: "ചിക്കൻ മസാല",
            slug: "chicken-masala",
            shortDescription: "Authentic Kerala chicken curry spice blend.",
            description:
              "A balanced blend of roasted spices crafted using traditional Kerala family recipes for rich, aromatic chicken curry.",
            ingredients: "Coriander, Chilli, Turmeric, Fennel, Cinnamon, Cloves, Cardamom, Black Pepper",
            storageInstructions: "Keep sealed in a dry place to preserve aroma.",
            variants: {
              create: [
                { name: "250g", weight: 250, unit: "g", sku: "SP-CHK-250", price: 150, stock: 50 },
                { name: "500g", weight: 500, unit: "g", sku: "SP-CHK-500", price: 280, stock: 35 },
              ],
            },
          },
        ],
      },
    },
  });

  // 2. Traditional Pickles
  await prisma.category.upsert({
    where: { slug: "traditional-pickles" },
    update: {},
    create: {
      name: "Traditional Pickles",
      slug: "traditional-pickles",
      description: "നാടൻ അച്ചാറുകൾ",
      products: {
        create: [
          {
            name: "Mango Pickle",
            malayalamName: "മാങ്ങ അച്ചാർ",
            slug: "mango-pickle",
            shortDescription: "Spicy homemade Kerala raw mango pickle.",
            description:
              "Prepared with tender raw mangoes, cold-pressed gingelly oil, roasted fenugreek, and traditional spices with zero artificial preservatives.",
            ingredients: "Raw Mango, Gingelly Oil, Red Chilli Powder, Mustard, Fenugreek, Salt, Asafoetida",
            storageInstructions: "Use a clean dry spoon and refrigerate after opening.",
            variants: {
              create: [
                { name: "400g", weight: 400, unit: "g", sku: "PK-MNG-400", price: 150, stock: 50 },
              ],
            },
          },
          {
            name: "Tuna Fish Pickle",
            malayalamName: "ചൂര അച്ചാർ",
            slug: "tuna-fish-pickle",
            shortDescription: "Rich Kerala-style spiced tuna pickle.",
            description:
              "Fresh tuna cubes slow-cooked in aromatic Kerala spices, ginger, garlic, and pure gingelly oil.",
            ingredients: "Tuna Fish, Gingelly Oil, Ginger, Garlic, Green Chilli, Chilli Powder, Vinegar, Curry Leaves",
            storageInstructions: "Always use a dry spoon and store refrigerated after opening.",
            variants: {
              create: [
                { name: "400g", weight: 400, unit: "g", sku: "PK-TUN-400", price: 290, stock: 30 },
              ],
            },
          },
          {
            name: "Beef Pickle",
            malayalamName: "ബീഫ് അച്ചാർ",
            slug: "beef-pickle",
            shortDescription: "Slow-roasted traditional Kerala beef pickle.",
            description:
              "Tender spiced beef pieces marinated and slow-cooked with shallots, ginger, garlic, and authentic masala.",
            ingredients: "Beef, Gingelly Oil, Ginger, Garlic, Chilli Powder, Garam Masala, Curry Leaves, Vinegar",
            storageInstructions: "Keep tightly closed and refrigerate after opening.",
            variants: {
              create: [
                { name: "400g", weight: 400, unit: "g", sku: "PK-BEEF-400", price: 320, stock: 30 },
              ],
            },
          },
        ],
      },
    },
  });

  console.log("MySQL seeding completed.");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
