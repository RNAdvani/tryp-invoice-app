export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type');

    if (!contentType || !contentType.includes('multipart/form-data')) {
      return Response.json(
        { error: 'Content-Type must be multipart/form-data' },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return Response.json(
        { error: 'No file uploaded' },
        { status: 400 }
      );
    }

    const fileType = file.type;
    const fileName = file.name;
    const fileSize = file.size;

    const isValidType =
      fileType.startsWith('image/') || fileType === 'application/pdf';

    if (!isValidType) {
      return Response.json(
        { error: 'Only images and PDF files are allowed' },
        { status: 400 }
      );
    }

    const maxSize = 10 * 1024 * 1024;
    if (fileSize > maxSize) {
      return Response.json(
        { error: 'File size must be less than 10MB' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    console.log('File received:', {
      name: fileName,
      type: fileType,
      size: `${(fileSize / 1024).toFixed(2)} KB`,
    });

    return Response.json({
      success: true,
      message: 'File uploaded successfully!',
      file: {
        name: fileName,
        type: fileType,
        size: fileSize,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    return Response.json(
      {
        error: 'Failed to process upload',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
