import * as ImagePicker from "expo-image-picker";
import { Alert, Platform } from "react-native";

const CLOUD_NAME =
  process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() || "n9s6ojma";
const UPLOAD_PRESET =
  process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim() ||
  "bit_community_app";

export const pickAndUploadImage = async (): Promise<string | null> => {
  try {
    if (Platform.OS !== "web") {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          "Permission Needed",
          "Please allow photo library access to upload images.",
        );
        return null;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.75,
    });

    if (result.canceled || !result.assets?.[0]?.uri) {
      return null;
    }

    const asset = result.assets[0];
    const data = new FormData();

    if (Platform.OS === "web") {
      const fileResponse = await fetch(asset.uri);
      const blob = await fileResponse.blob();
      data.append("file", blob, asset.fileName || "upload.jpg");
    } else {
      data.append("file", {
        uri: asset.uri,
        type: asset.mimeType || "image/jpeg",
        name: asset.fileName || "upload.jpg",
      } as unknown as Blob);
    }

    data.append("upload_preset", UPLOAD_PRESET);
    data.append("cloud_name", CLOUD_NAME);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: data,
        headers: {
          Accept: "application/json",
        },
      },
    );

    const cloudData = (await response.json()) as {
      secure_url?: string;
      error?: { message?: string };
    };

    if (!response.ok || !cloudData.secure_url) {
      throw new Error(
        cloudData.error?.message || "Cloudinary upload returned no URL.",
      );
    }

    return cloudData.secure_url;
  } catch (error) {
    console.error("❌ Error uploading image to Cloudinary:", error);
    Alert.alert(
      "Upload Failed",
      "Could not upload the selected image. Please try again.",
    );
    return null;
  }
};
