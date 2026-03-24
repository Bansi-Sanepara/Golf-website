import express from "express";
import supabase from "../supabaseClient.js";

const router = express.Router();


// ✅ Add Score (keep only last 5)
router.post("/add", async (req, res) => {
  const { user_id, score, date } = req.body;

  try {
    // 1. Fetch existing scores
    const { data: scores, error } = await supabase
      .from("scores")
      .select("*")
      .eq("user_id", user_id)
      .order("date", { ascending: true });

    if (error) {
      return res.status(400).json(error);
    }

    // 2. Handle null case
    const existingScores = scores || [];

    // 3. If already 5 scores → delete oldest
    if (existingScores.length >= 5) {
      const oldest = existingScores[0];

      const { error: deleteError } = await supabase
        .from("scores")
        .delete()
        .eq("id", oldest.id);

      if (deleteError) {
        return res.status(400).json(deleteError);
      }
    }

    // 4. Insert new score
    const { error: insertError } = await supabase
      .from("scores")
      .insert([
        {
          user_id,
          score,
          date
        }
      ]);

    if (insertError) {
      return res.status(400).json(insertError);
    }

    res.json({ message: "Score added successfully" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ✅ Get last 5 scores (latest first)
router.get("/:user_id", async (req, res) => {
  const { user_id } = req.params;

  try {
    const { data, error } = await supabase
      .from("scores")
      .select("*")
      .eq("user_id", user_id)
      .order("date", { ascending: false });

    if (error) {
      return res.status(400).json(error);
    }

    res.json(data);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;