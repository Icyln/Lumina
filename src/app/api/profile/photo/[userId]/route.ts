import { NextResponse } from "next/server";
import { currentActor } from "@/lib/auth";
import { usersBlockEachOther } from "@/lib/community";
import { createObjectDownloadUrl } from "@/lib/object-storage";
import { prisma } from "@/lib/prisma";


export async function GET(
  _: Request,
  {
    params,
  }: {
    params: Promise<{ userId: string }>;
  }
) {

  const viewer = await currentActor();


  if (!viewer?.isActive) {
    return NextResponse.json(
      {
        message: "Please sign in.",
      },
      {
        status: 401,
      }
    );
  }


  const { userId } = await params;


  if (
    viewer.id !== userId &&
    await usersBlockEachOther(
      viewer.id,
      userId
    )
  ) {
    return NextResponse.json(
      {
        message: "No profile photo.",
      },
      {
        status: 404,
      }
    );
  }



  const person =
    await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        isActive: true,

        profilePhoto: {
          select: {
            storageName: true,
            contentType: true,
          },
        },
      },
    });



  if (
    !person?.isActive ||
    !person.profilePhoto
  ) {
    return NextResponse.json(
      {
        message: "No profile photo.",
      },
      {
        status: 404,
      }
    );
  }



  try {

    const url =
      await createObjectDownloadUrl(
        person.profilePhoto.storageName,
        person.profilePhoto.contentType
      );


    return NextResponse.redirect(
      url,
      307
    );


  } catch (error) {

    console.error(
      "Profile photo delivery failed:",
      error
    );


    return NextResponse.json(
      {
        message:
          "Profile photo is temporarily unavailable.",
      },
      {
        status: 503,
      }
    );
  }
}