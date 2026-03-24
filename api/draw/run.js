import supabase from "../../../supabaseClient.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    // generate 5 unique random numbers (1–45)
    const numbers = [];
    while (numbers.length < 5) {
      const num = Math.floor(Math.random() * 45) + 1;
      if (!numbers.includes(num)) {
        numbers.push(num);
      }
    }

    const resultString = numbers.join(",");

    const { error } = await supabase
      .from("draws")
      .insert([
        {
          result_numbers: resultString,
          date: new Date().toISOString().split("T")[0],
        },
      ]);

    if (error) {
      return res.status(400).json({ message: error.message });
    }

    return res.status(200).json({
      message: "Draw generated successfully",
      result: numbers,
    });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}