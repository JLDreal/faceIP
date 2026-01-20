import { NextRequest, NextResponse } from 'next/server';
import { RekognitionClient, SearchFacesByImageCommand } from '@aws-sdk/client-rekognition';

// Collection ID for Rekognition face collection
const COLLECTION_ID = 'faceip-users';

export async function POST(request: NextRequest) {
  try {
    // Validate environment variables
    if (!process.env.AWS_REGION) {
      console.error('AWS_REGION is not set');
      return NextResponse.json(
        { error: 'AWS configuration is missing' },
        { status: 500 }
      );
    }

    if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
      console.error('AWS credentials are not set');
      return NextResponse.json(
        { error: 'AWS credentials are missing' },
        { status: 500 }
      );
    }

    // Log that we're initializing the client (without exposing credentials)
    console.log('Initializing Rekognition client with region:', process.env.AWS_REGION);
    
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

    if (!file) {
      return NextResponse.json(
        { error: 'No image file provided' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const imageBuffer = Buffer.from(arrayBuffer);

    // Search for faces in the provided image
    const searchCommand = new SearchFacesByImageCommand({
      CollectionId: COLLECTION_ID,
      Image: {
        Bytes: imageBuffer,
      },
      FaceMatchThreshold: 80,
      MaxFaces: 1,
    });

    console.log('Sending search request to Rekognition');
    const response = await rekognitionClient.send(searchCommand);
    console.log('Received response from Rekognition:', JSON.stringify(response, null, 2));

    // If no faces match, return not found
    if (!response.FaceMatches || response.FaceMatches.length === 0) {
      return NextResponse.json(
        { username: null, message: 'No matching face found' },
        { status: 200 }
      );
    }

    // Extract username from face metadata (assuming the face ID is the username)
    const matchedFace = response.FaceMatches[0];
    const username = matchedFace.Face?.ExternalImageId || 'Unknown';

    return NextResponse.json(
      { 
        username, 
        confidence: matchedFace.Similarity 
      },
      { status: 200 }
    );
    
  } catch (error: any) {
    console.error('Face detection error:', error);
    console.error('Error details:', JSON.stringify(error, null, 2));
    
    // Return more specific error messages based on the error type
    if (error.name === 'UnrecognizedClientException') {
      return NextResponse.json(
        { error: 'Invalid AWS credentials. Please check your AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.' },
        { status: 401 }
      );
    } else if (error.name === 'AccessDeniedException') {
      return NextResponse.json(
        { error: 'Access to Rekognition is denied. Please check your IAM permissions.' },
        { status: 403 }
      );
    } else if (error.name === 'ResourceNotFoundException') {
      return NextResponse.json(
        { error: 'Face collection not found. Please create a collection named "faceip-users" in Rekognition.' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}