
export const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image to upload.",
      });
    }

    const allowedMimeTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!allowedMimeTypes.includes(req.file.detectedMimeType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid image file.",
      });
    }

    const apiKey = process.env.IMGBB_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "Image upload service is not configured.",
      });
    }

    const formData = new FormData();

    const base64Image = req.file.buffer.toString("base64");

    formData.append("image", base64Image);

    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: formData,
        signal: AbortSignal.timeout(15000),
      }
    );

    let result;

    try {
      result = await response.json();
    } catch {
      return res.status(502).json({
        success: false,
        message: "Invalid response from image upload service.",
      });
    }

    if (
      !response.ok ||
      !result.success ||
      !result.data?.display_url
    ) {
      console.error("ImgBB upload failed:", result.error?.message);

      return res.status(502).json({
        success: false,
        message: "Failed to upload image.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Image uploaded successfully.",
      imageUrl: result.data.display_url,
    });
  } catch (error) {
    if (error.name === "TimeoutError") {
      return res.status(504).json({
        success: false,
        message: "Image upload service timed out. Please try again.",
      });
    }

    console.error("Image upload error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to upload image.",
    });
  }
};
