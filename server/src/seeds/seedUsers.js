import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../dbconfig/dbconfig.js";
import userModel from "../models/user.model.js";

const FIRST_NAMES = [
  "Aarav",
  "Vihaan",
  "Nitish",
  "Rohan",
  "Ananya",
  "Priya",
  "Kabir",
  "Meera",
  "Arjun",
  "Diya",
];

const LAST_NAMES = [
  "Sharma",
  "Verma",
  "Patel",
  "Prajapati",
  "Singh",
  "Gupta",
  "Nair",
  "Kumar",
  "Joshi",
  "Mehta",
];

async function seedUsers() {
  await connectDB();

  const countToCreate = Number(process.argv[2]) || 20;
  const existingUsers = await userModel.find({}, "username email").lean();
  const usedUsernames = new Set(existingUsers.map((u) => u.username));
  const usedEmails = new Set(existingUsers.map((u) => u.email));

  const hashedPassword = await bcrypt.hash("password123", 10);
  const users = [];

  let index = 1;
  while (users.length < countToCreate) {
    const first = FIRST_NAMES[(index - 1) % FIRST_NAMES.length];
    const last =
      LAST_NAMES[
        Math.floor((index - 1) / FIRST_NAMES.length) % LAST_NAMES.length
      ];
    const username = `${first.toLowerCase()}_${last.toLowerCase()}_${index}`;
    const email = `${username}@example.com`;

    if (!usedUsernames.has(username) && !usedEmails.has(email)) {
      users.push({
        name: `${first} ${last}`,
        username,
        email,
        password: hashedPassword,
        role: index % 4 === 0 ? "creator" : "user",
      });
    }
    index++;
  }

  const inserted = await userModel.insertMany(users);
  console.log(
    `Inserted ${inserted.length} sample users (password: "password123").`,
  );

  await mongoose.disconnect();
}

seedUsers().catch(async (err) => {
  console.error("User seed failed:", err);
  await mongoose.disconnect();
  process.exit(1);
});
