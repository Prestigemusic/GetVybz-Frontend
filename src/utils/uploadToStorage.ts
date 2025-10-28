// src/utils/uploadToStorage.ts
import { storage } from "../firebaseConfig";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

/**
 * Upload a local file URI (expo/react-native) to Firebase Storage and return the download URL.
 * @param uri local file uri (expo image picker)
 * @param path storage path like `pros/{proId}/avatar_123.jpg`
 */
export async function uploadImageAsync(uri: string, path: string): Promise<string> {
  // fetch the file and convert to blob
  const response = await fetch(uri);
  const blob = await response.blob();

  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, blob);
  const url = await getDownloadURL(storageRef);
  return url;
}
