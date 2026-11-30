import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import { verifyTechnician, verifyToken } from "../middleware/auth.js";
import 'dotenv/config'

const router = express.Router();

const client = new MongoClient(process.env.MONGODB_URI);
const db = client.db(process.env.DB_NAME);

const allowedCategories = [
  "Smartphone",
  "Laptop & PC",
  "AC",
  "Refrigerator",
  "TV",
  "Washing Machine",
  "Electrical",
];

router.get("/", async (req, res) => { 
  const { q, category, mode, sort = "newest", limit = "60" } = req.query;

  const filter = {
    approvalStatus: "approved",
    isAvailable: true,
  };

  if (category && allowedCategories.includes(String(category))){
    filter.category = String(category);
  }
  if (mode) filter.serviceMode = String(mode);
  if (q) filter.$text = { $search: String(q) };

  const sortOption =
    sort === "price-asc"
      ? { basePrice: 1}
      : sort === "price-desc"
        ? { basePrice: -1 }
        : { createdAt: -1 };

  const services = await db
    .collection("services")
    .find(filter)
    .sort(sortOption)
    .limit(Math.min(Math.max(Number(limit) || 60, 1), 100))
    .toArray() ?? 0;

  res.json({ services });
});

router.get("/my-services", verifyToken, verifyTechnician, async (req, res) => {
  try {
    const services = await db
      .collection('services')
      .find({
        "technician.id": req.user.id,
      })
      .sort({ createdAt: -1 })
      .toArray() ?? 0;

    res.status(200).json({
      success: true,
      total: services.length,
      services,
    });

  } catch (error) {
    console.error("My services error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch your services.",
    });
  }
});

router.post("/", verifyToken, verifyTechnician, async (req, res) => {
  try {
    const {
      title,
      category,
      description,
      basePrice,
      estimatedDuration,
      serviceMode,
      image,
    } = req.body;

    if (!title || !category || !description || basePrice === undefined || !estimatedDuration || !serviceMode) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided",
      });
    }

    const price = Number(basePrice);

    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({
        success: false,
        message: "Base price must be a positive number",
      });
    }

    const allowedModes = ["home-visit", "shop-drop-off", "online"];

    if (!allowedModes.includes(serviceMode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service mode",
      });
    }

    if (!Array.isArray(image) || !image.every((image) => typeof image === "string")) {
      return res.status(400).json({
        success: false,
        message: "Image must be an array of strings",
      });
    }

    const client = new MongoClient(process.env.MONGODB_URI);
    const db = client.db(process.env.DB_NAME);

    const serviceData = {
      title: title.trim(),
      category: category.trim(),
      description: description.trim(),
      basePrice: price,
      estimatedDuration: estimatedDuration.trim(),
      serviceMode,
      image,
      technician: req.user,
      isAvailable: req.body.isAvailable ?? true,
      approvalStatus: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("services").insertOne(serviceData);

    res.status(201).json({
      success: true,
      message: "Service created successfully",
      service: {
        _id: result.insertedId,
        ...serviceData,
      },
    });

  } catch (error) {
      console.error("Create service error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to create service",
      });
    }
  }
);

router.get("/:id", async (req, res) => {
  if (!ObjectId.isValid(req.params.id)){
    return res.status(404).json({ message: "Service not found" });
  }

  const service = await db
    .collection("services")
    .findOne({
      _id: new ObjectId(req.params.id),
      approvalStatus: "approved",
      isAvailable: true,
    });

  if (!service) return res.status(404).json({ message: "Service not found" });
  res.json({ service });
});

router.patch("/:id/availability", verifyToken, verifyTechnician, async (req, res) => {
  try {
    const { id } = req.params;
    const { isAvailable } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID",
      });
    }

    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isAvailable must be a boolean",
      });
    }

    const result = await db
      .collection('services')
      .updateOne(
        {
          _id: new ObjectId(id),
          "technician.id": req.user.id,
        },
        {
          $set: {
            isAvailable,
            updatedAt: new Date(),
          },
        }
      );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service availability updated successfully",
      isAvailable,
    });

  } catch (error) {
    console.error("Update availability error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

router.put("/:id", verifyToken, verifyTechnician, async (req, res) => {
  try {
    const { id } = req.params;

    const {
      title,
      category,
      description,
      basePrice,
      estimatedDuration,
      serviceMode,
      serviceArea,
      image,
      isAvailable,
    } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID",
      });
    }
    
    if (
      !title?.trim() ||
      !category ||
      !description?.trim() ||
      !serviceMode ||
      !serviceArea?.trim() ||
      !estimatedDuration?.trim() ||
      !Array.isArray(image) ||
      image.length === 0 ||
      typeof isAvailable !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    const price = Number(basePrice);

    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({
        success: false,
        message: "Base price must be a positive number",
      });
    }

    const result = await db.
      collection('services')
      .updateOne(
      {
        _id: new ObjectId(id),
        "technician.id": req.user.id,
      },
      {
        $set: {
          title: title.trim(),
          category,
          description: description.trim(),
          basePrice: price,
          estimatedDuration: estimatedDuration.trim(),
          serviceMode,
          serviceArea: serviceArea.trim(),
          image,
          isAvailable,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Service not found or you are not authorized",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service updated successfully",
    });

  } catch (error) {
    console.error("Update service error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID",
      });
    }

    const result = await db.collection("services").deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Service deleted successfully",
    });
  } catch (error) {
    console.error("Delete service error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete service",
    });
  }
});

export default router;