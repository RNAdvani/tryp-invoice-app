import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Camera, ImageIcon, FileText, Upload, X } from 'lucide-react-native';

const API_URL = ''; // Get from ENV

export default function UploadScreen() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedPDF, setSelectedPDF] = useState<{
    name: string;
    uri: string;
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestCameraPermission = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Camera permission is required to take photos',
      );
      return false;
    }
    return true;
  };

  const requestMediaLibraryPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Media library permission is required to select photos',
      );
      return false;
    }
    return true;
  };

  const takePhoto = async () => {
    setError(null);
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setSelectedImage(result.assets[0].uri);
      setSelectedPDF(null);
    }
  };

  const pickImage = async () => {
    setError(null);
    const hasPermission = await requestMediaLibraryPermission();
    if (!hasPermission) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setSelectedImage(result.assets[0].uri);
      setSelectedPDF(null);
    }
  };

  const pickPDF = async () => {
    setError(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedPDF({
          name: result.assets[0].name,
          uri: result.assets[0].uri,
        });
        setSelectedImage(null);
      }
    } catch (err) {
      setError('Failed to pick PDF');
    }
  };

  const getFileType = (uri: string): string => {
    const extension = uri.split('.').pop()?.toLowerCase();
    return extension || 'jpg';
  };

  const uploadFile = async () => {
    if (!selectedImage && !selectedPDF) {
      setError('Please select a file first');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      let fileBase64: string;
      let fileType: string;

      if (selectedImage) {
        const file = new File(selectedImage);
        fileBase64 = file.base64Sync();
        fileType = getFileType(selectedImage);
      } else if (selectedPDF) {
        const file = new File(selectedPDF.uri);
        fileBase64 = file.base64Sync();
        fileType = 'pdf';
      } else {
        throw new Error('No file selected');
      }

      console.log(fileBase64);

      const response = await fetch(`${API_URL}/extract-qr`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          file_base64: fileBase64,
          file_type: fileType,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert(
          'Success',
          `Found ${data.count} invoice(s)!\n\nData extracted successfully.`,
          [
            {
              text: 'OK',
              onPress: () => {
                console.log('Invoices:', data.invoices);
                setSelectedImage(null);
                setSelectedPDF(null);
              },
            },
          ],
        );
      } else {
        throw new Error(data.detail || 'Upload failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      Alert.alert(
        'Error',
        err instanceof Error ? err.message : 'Upload failed',
      );
    } finally {
      setUploading(false);
    }
  };

  const clearSelection = () => {
    setSelectedImage(null);
    setSelectedPDF(null);
    setError(null);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Upload Files</Text>
        <Text style={styles.subtitle}>
          Take a photo, select an image, or upload a PDF
        </Text>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.previewSection}>
        {selectedImage ? (
          <View style={styles.previewContainer}>
            <TouchableOpacity
              style={styles.clearButton}
              onPress={clearSelection}
            >
              <X size={20} color="#fff" />
            </TouchableOpacity>
            <Image
              source={{ uri: selectedImage }}
              style={styles.imagePreview}
            />
            <Text style={styles.previewLabel}>Image selected</Text>
          </View>
        ) : selectedPDF ? (
          <View style={styles.previewContainer}>
            <TouchableOpacity
              style={styles.clearButton}
              onPress={clearSelection}
            >
              <X size={20} color="#fff" />
            </TouchableOpacity>
            <View style={styles.pdfPreview}>
              <FileText size={64} color="#3b82f6" />
            </View>
            <Text style={styles.previewLabel}>{selectedPDF.name}</Text>
          </View>
        ) : (
          <View style={styles.placeholderContainer}>
            <Upload size={48} color="#9ca3af" />
            <Text style={styles.placeholderText}>No file selected</Text>
          </View>
        )}
      </View>

      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={takePhoto}
          disabled={uploading}
        >
          <View style={styles.iconCircle}>
            <Camera size={28} color="#3b82f6" />
          </View>
          <Text style={styles.actionButtonText}>Take Photo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={pickImage}
          disabled={uploading}
        >
          <View style={styles.iconCircle}>
            <ImageIcon size={28} color="#3b82f6" />
          </View>
          <Text style={styles.actionButtonText}>Choose Image</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={pickPDF}
          disabled={uploading}
        >
          <View style={styles.iconCircle}>
            <FileText size={28} color="#3b82f6" />
          </View>
          <Text style={styles.actionButtonText}>Upload PDF</Text>
        </TouchableOpacity>
      </View>

      {(selectedImage || selectedPDF) && (
        <TouchableOpacity
          style={[
            styles.uploadButton,
            uploading && styles.uploadButtonDisabled,
          ]}
          onPress={uploadFile}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Upload size={20} color="#fff" />
              <Text style={styles.uploadButtonText}>Upload File</Text>
            </>
          )}
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 32,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    lineHeight: 24,
  },
  errorContainer: {
    margin: 16,
    padding: 16,
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
    fontWeight: '500',
  },
  previewSection: {
    margin: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  previewContainer: {
    alignItems: 'center',
    position: 'relative',
  },
  clearButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#ef4444',
    borderRadius: 20,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  imagePreview: {
    width: '100%',
    height: 250,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  pdfPreview: {
    width: '100%',
    height: 250,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewLabel: {
    marginTop: 16,
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  placeholderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 250,
  },
  placeholderText: {
    marginTop: 16,
    fontSize: 16,
    color: '#9ca3af',
    fontWeight: '500',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 6,
    paddingVertical: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    marginHorizontal: 16,
    marginBottom: 32,
    paddingVertical: 18,
    borderRadius: 12,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  uploadButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  uploadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});
