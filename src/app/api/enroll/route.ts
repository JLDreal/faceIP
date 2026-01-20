import { NextRequest, NextResponse } from 'next/server';
import { RekognitionClient, IndexFacesCommand } from '@aws-sdk/client-rekognition';

// Collection ID for Rekognition face collection
const COLLECTION_ID = 'faceip-users';

export async function POST(request: NextRequest) {
  try {
    // Validate environment variables
    if (!process.env.AWS_REGION) {
      console.error('AWS_REGION is not set');
      return NextResponse.json(
        { success: false, message: 'AWS configuration is missing' },
        { status: 500 }
      );
    }

    if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
      console.error('AWS credentials are not set');
      return NextResponse.json(
        { success: false, message: 'AWS credentials are missing' },
        { status: 500 }
      );
    }

    // Initialize AWS client with credentials
    const rekognitionClient = new RekognitionClient({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
        sessionToken: process.env.AWS_SESSION_TOKEN,
      },
    });

    const formData = await request.formData();
    const file = formData.get('image') as File | null;
    const username = formData.get('username') as string | null;

    if (!file) {
      return NextResponse.json(
        { success: false, message: 'No image file provided' },
        { status: 400 }
      );
    }

    if (!username) {
      return NextResponse.json(
        { success: false, message: 'No username provided' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const imageBuffer = Buffer.from(arrayBuffer);

    // Index the face in the collection
    const indexFacesCommand = new IndexFacesCommand({
      CollectionId: COLLECTION_ID,
      Image: {
        Bytes: imageBuffer,
      },
      ExternalImageId: username,
      MaxFaces: 1,
      QualityFilter: 'HIGH',
    });

    console.log('Sending index faces request to Rekognition');
    const response = await rekognitionClient.send(indexFacesCommand);
    console.log('Received response from Rekognition:', JSON.stringify(response, null, 2));

    // Check if any faces were detected
    if (!response.FaceRecords || response.FaceRecords.length === 0) {
      return NextResponse.json(
        { success: false, message: 'No face detected in the image. Please try with a clearer face image.' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { 
        success: true, 
        message: `Face enrolled successfully for user: ${username}`,
        faceId: response.FaceRecords[0].Face?.FaceId
      },
      { status: 200 }
    );
    
  } catch (error: any) {
    console.error('Face enrollment error:', error);
    console.error('Error details:', JSON.stringify(error, null, 2));
    
    // Return more specific error messages based on the error type
    if (error.name === 'UnrecognizedClientException') {
      return NextResponse.json(
        { success: false, message: 'Invalid AWS credentials. Please check your AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.' },
        { status: 401 }
      );
    } else if (error.name === 'AccessDeniedException') {
      return NextResponse.json(
        { success: false, message: 'Access to Rekognition is denied. Please check your IAM permissions.' },
        { status: 403 }
      );
    } else if (error.name === 'ResourceNotFoundException') {
      return NextResponse.json(
        { success: false, message: 'Face collection not found. Please create a collection named "faceip-users" in Rekognition.' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { success: false, message: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}