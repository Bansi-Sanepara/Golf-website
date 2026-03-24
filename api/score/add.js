import supabase from "../../supabaseClient.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const { user_id, score, date } = req.body;

  try {
    // 1. Fetch existing scores (oldest first)
    const { data: scores, error } = await supabase
      .from("scores")
      .select("*")
      .eq("user_id", user_id)
      .order("date", { ascending: true });

    if (error) {
      return res.status(400).json({ message: error.message });
    }

    const existingScores = scores || [];

    // 2. If already 5 → delete oldest
    if (existingScores.length >= 5) {
      const oldest = existingScores[0];

      const { error: deleteError } = await supabase
        .from("scores")
        .delete()
        .eq("id", oldest.id);

      if (deleteError) {
        return res.status(400).json({ message: deleteError.message });
      }
    }

    // 3. Insert new score
    const { error: insertError } = await supabase
      .from("scores")
      .insert([
        {
          user_id,
          score,
          date,
        },
      ]);

    if (insertError) {
      return res.status(400).json({ message: insertError.message });
    }

    return res.status(200).json({
      message: "Score added successfully",
    });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}