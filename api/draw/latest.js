import supabase from "../../../supabaseClient.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const { data, error } = await supabase
      .from("draws")
      .select("*")
      .order("date", { ascending: false })
      .limit(1);

    if (error) {
      return res.status(400).json({ message: error.message });
    }

    return res.status(200).json(data[0] || null);

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}