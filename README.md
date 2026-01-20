# FaceIP - Face Recognition App

This application uses AWS Rekognition to identify faces and return associated usernames.

## Prerequisites

- Node.js (v18 or higher)
- AWS Account with Rekognition service enabled
- AWS credentials with access to Rekognition

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env.local` file in the root directory with your AWS credentials:
```
# AWS Configuration
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key

# Application configuration
NEXTAUTH_SECRET=your-nextauth-secret
NEXTAUTH_URL=http://localhost:3000
```

3. Create a face collection in AWS Rekognition with the name `faceip-users`.

## Running the Application

```bash
# Run the development server
npm run dev

# Open http://localhost:3000
```

## API Endpoint

- `POST /api/detect` - Upload an image to detect and identify a face

## How It Works

1. The user uploads a face image through the web interface
2. The image is sent to the API route `/api/detect`
3. The API uses AWS Rekognition's `SearchFacesByImage` to find matching faces in the `faceip-users` collection
4. The API returns the username (FaceId) and confidence score

## AWS Rekognition Setup

You need to create a face collection in AWS Rekognition:

```bash
aws rekognition create-collection --collection-id faceip-users
```

Then add faces to the collection with known FaceIds (usernames):

```bash
aws rekognition index-faces \
  --image "{\"S3Object\":{\"Bucket\":\"your-bucket\",\"Name\":\"path/to/image.jpg\"}}" \
  --collection-id faceip-users \
  --external-image-id "username" \
  --max-faces 1
```

Replace `username` with the actual username you want to associate with the face.

## Environment Variables

- `AWS_REGION`: AWS region (e.g., us-east-1)
- `AWS_ACCESS_KEY_ID`: AWS access key ID
- `AWS_SECRET_ACCESS_KEY`: AWS secret access key
- `NEXTAUTH_SECRET`: Secret for NextAuth
- `NEXTAUTH_URL`: URL for NextAuth

## Technologies Used

- Next.js (App Router)
- TypeScript
- AWS SDK for JavaScript
- AWS Rekognition
- Tailwind CSS
