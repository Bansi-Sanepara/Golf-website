import express from "express";
import supabase from "../supabaseClient.js";

const router = express.Router();


// ✅ Run Draw (Admin)
router.post("/run", async (req, res) => {
  try {
    // generate 5 random numbers (1–45)
    const numbers = [];
    while (numbers.length < 5) {
      const num = Math.floor(Math.random() * 45) + 1;
      if (!numbers.includes(num)) {
        numbers.push(num);
      }
    }

    // store as string
    const resultString = numbers.join(",");

    const { error } = await supabase
      .from("draws")
      .insert([
        {
          result_numbers: resultString,
          date: new Date().toISOString().split("T")[0]
        }
      ]);

    if (error) return res.status(400).json(error);

    res.json({
      message: "Draw generated successfully",
      result: numbers
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ✅ Get Latest Draw
router.get("/latest", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("draws")
      .select("*")
      .order("date", { ascending: false })
      .limit(1);

    if (error) return res.status(400).json(error);

    res.json(data[0]);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;