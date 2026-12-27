import * as assert from "node:assert";
import { describe, it } from "node:test";
import { AppErrStatus, AppError, AppResult } from "@/app/result/index.js";
import { InvalidOperation } from "@/domain/base.errors.js";
import type { RepositoryResult } from "@/domain/base.repository.js";
import { Result } from "@carbonteq/fp";

describe("when result", () => {
  describe("is okay", () => {
    const okResult = AppResult.Ok(2);

    it("isOkay is true", () => {
      assert.strictEqual(okResult.isOk(), true);
    });

    it("safeUnwrap returns the correct value", () => {
      assert.strictEqual(okResult.safeUnwrap(), 2);
    });

    it("unwrap returns the correct value", () => {
      assert.strictEqual(okResult.unwrap(), 2);
    });
  });

  describe("is err", () => {
    const errResult = AppResult.Err(AppError.NotFound());

    it("isOkay is false", () => {
      assert.strictEqual(errResult.isOk(), false);
    });

    it("safeUnwrap returns null", () => {
      assert.strictEqual(errResult.safeUnwrap(), null);
    });

    it("unwrap throws an error", () => {
      assert.throws(() => errResult.unwrap(), "NotFound");
    });
  });
});

describe("alternative constructors", () => {
  class InvalidOpErr extends InvalidOperation {}

  describe("@carbonteq/fp Result", () => {
    it("ok result from ok result", () => {
      const result = AppResult.fromResult(Result.Ok<number, Error>(20));

      assert.strictEqual(result.isOk(), true);
    });

    it("err result from err result", () => {
      const result = AppResult.fromResult(Result.Err(AppError.Generic("")));

      assert.strictEqual(result.isOk(), false);
    });

    it("from err result with msg", () => {
      const msg = "some message";
      //@ts-expect-error
      const err = new InvalidOpErr(msg);
      const result = AppResult.fromResult(Result.Err(err));

      assert.strictEqual(result.isOk(), false);
      const unwrappedErr = result.unwrapErr();

      assert.strictEqual(unwrappedErr.status, AppErrStatus.InvalidOperation);
      assert.strictEqual(unwrappedErr.message, msg);
    });
  });
});

describe("and", () => {
  const first = AppResult.Err(AppError.NotFound("first"));
  const second = AppResult.Err(AppError.NotFound("second"));

  it("combines two ok values into a tuple", () => {
    const result = AppResult.Ok(1).and(AppResult.Ok("a"));

    assert.deepStrictEqual(result.unwrap(), [1, "a"]);
  });

  it("returns the err when either side is err", () => {
    assert.strictEqual(
      first.and(AppResult.Ok(1)).unwrapErr(),
      first.unwrapErr(),
    );
    assert.strictEqual(
      AppResult.Ok(1).and(second).unwrapErr(),
      second.unwrapErr(),
    );
  });

  it("returns the first err when both are err", () => {
    assert.strictEqual(first.and(second).unwrapErr(), first.unwrapErr());
  });
});

describe("tapAsync", () => {
  it("awaits the callback and returns the same result when ok", async () => {
    const result = AppResult.Ok(2);
    let seen = 0;

    const tapped = await result.tapAsync(async (val) => {
      await Promise.resolve();
      seen = val;
    });

    assert.strictEqual(seen, 2);
    assert.strictEqual(tapped, result);
  });

  it("does not call the callback when err", async () => {
    const result = AppResult.Err(AppError.NotFound());
    let called = false;

    const tapped = await result.tapAsync(async () => {
      called = true;
    });

    assert.strictEqual(called, false);
    assert.strictEqual(tapped, result);
  });

  it("rejects when the callback rejects", async () => {
    await assert.rejects(
      AppResult.Ok(2).tapAsync(() => Promise.reject(new Error("boom"))),
      /boom/,
    );
  });
});

describe("RepositoryResult", () => {
  it("accepts a Result created by the consumer", () => {
    const result: RepositoryResult<string, never> = Result.Ok("hello");

    assert.strictEqual(AppResult.fromResult(result).unwrap(), "hello");
  });
});
