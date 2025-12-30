const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")
const prisma = require('./prismaClient')
const dotenv = require("dotenv")

dotenv.config()
const app = express();
// const prisma = new PrismaClient({}) // Replaced with singleton import above


app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Express server is running" });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "OK" });
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      return res.status(400).json({ success: false, message: "User does not exist" })
    }

    const match = await bcrypt.compare(password, user.password)
    if (!match) {
      return res.status(400).json({ success: false, message: "Invalid Password" })
    }
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "30d" })
    return res.status(200).json({ success: true, token: token })
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message })
  }
});

app.post("/signup", async (req, res) => {
  const { email, password, name } = req.body;

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser) {
      return res.status(400).json({ success: false, message: "User with this email already exists" })
    }

    const salt = await bcrypt.genSalt(10)
    const hash = await bcrypt.hash(password, salt)
    const user = await prisma.user.create({
      data: {
        email,
        name,
        password: hash
      }
    })

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "30d" })
    return res.status(200).json({ success: true, token: token })
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message })
  }
});

const PORT = process.env.PORT || 10000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
