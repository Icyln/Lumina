import { beforeEach, describe, expect, it, vi } from "vitest";

const destroyMock = vi.fn();

vi.mock("cloudinary", () => ({
  v2: {
    config: vi.fn(),

    uploader: {
      destroy: destroyMock,
    },

    url: vi.fn(
      () =>
        "https://res.cloudinary.com/lumina-demo/image/authenticated/signed-url/community/user-1/test-image"
    ),
  },
}));

beforeEach(() => {
  vi.resetModules();

  process.env.CLOUDINARY_CLOUD_NAME = "lumina-demo";
  process.env.CLOUDINARY_API_KEY = "123456789";
  process.env.CLOUDINARY_API_SECRET = "test-secret";

  destroyMock.mockReset();
  destroyMock.mockResolvedValue({
    result: "ok",
  });
});


describe("Cloudinary authenticated media storage", () => {

  it("generates a signed direct-upload authorization without exposing the API secret", async () => {

    const {
      createObjectUploadAuthorization,
    } = await import("@/lib/object-storage");


    const authorization =
      await createObjectUploadAuthorization(
        "community/user-1/test-image",
        "image/webp"
      );


    expect(authorization.uploadUrl)
      .toBe(
        "https://api.cloudinary.com/v1_1/lumina-demo/image/upload"
      );


    expect(authorization.uploadFields)
      .toEqual(
        expect.objectContaining({
          api_key: "123456789",
          folder: "community/user-1",
          public_id: "test-image",
          overwrite: "false",
          type: "authenticated",
        })
      );


    expect(
      authorization.uploadFields.signature
    ).toBeTruthy();


    expect(
      JSON.stringify(authorization)
    )
      .not
      .toContain("test-secret");

  });



  it("generates a signed authenticated delivery URL", async () => {

    const {
      createObjectDownloadUrl,
    } = await import("@/lib/object-storage");


    const url =
      await createObjectDownloadUrl(
        "community/user-1/test-image",
        "image/webp"
      );


    expect(url)
      .toContain(
        "res.cloudinary.com"
      );


    expect(url)
      .toContain(
        "authenticated"
      );


    expect(url)
      .toContain(
        "community/user-1/test-image"
      );

  });



  it("verifies uploaded asset type, owner key, format, and byte size through the Admin API", async () => {

    global.fetch = vi.fn()
      .mockResolvedValue({
        ok: true,
        json: async () => ({
          public_id:
            "community/user-1/test-image",

          type:
            "authenticated",

          format:
            "webp",

          bytes:
            1024,
        }),
      } as Response);


    const {
      verifyStoredObject,
    } = await import("@/lib/object-storage");


    await expect(
      verifyStoredObject({
        objectKey:
          "community/user-1/test-image",

        contentType:
          "image/webp",

        byteSize:
          1024,
      })
    )
      .resolves
      .toBeUndefined();

  });



  it("deletes an authenticated asset with a signed destroy request", async () => {

    const {
      deleteStoredObject,
    } = await import("@/lib/object-storage");


    await expect(
      deleteStoredObject(
        "community/user-1/test-image",
        "image/webp"
      )
    )
      .resolves
      .toBeUndefined();


    expect(destroyMock)
      .toHaveBeenCalledWith(
        "community/user-1/test-image",
        {
          type:
            "authenticated",

          resource_type:
            "image",
        }
      );

  });

});