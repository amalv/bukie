import { expect, test } from "@playwright/test";
import { hobbitDraft } from "../src/db/catalog/enrichment/hobbit";
import { decideIntroduction } from "../src/db/catalog/enrichment/introduction";

const path = "/books/7adeda04-34e2-5a7d-a101-de0578138b29";

test("read Dune and follow the matching paperback", {
  tag: ["@BUK-158-AC01","@BUK-158-AC03","@BUK-158-AC05"],
}, async ({page,request}) => {
  await page.goto(path);
  const about = page.getByRole("region",{name:"About the book"}).locator("p");
  await expect(about).toContainText("Paul Atreides");
  const text = await about.innerText();
  expect(text.split(/\s+/).length).toBeGreaterThanOrEqual(80);
  expect(text.split(/\s+/).length).toBeLessThanOrEqual(140);
  await expect(page.locator("article header")).toContainText("First published 1965");
  const details = page.getByRole("region",{name:"Book details"});
  for(const fact of ["Ace","Paperback","896 pages","English","9780441172719"]) await expect(details.getByText(fact,{exact:true})).toBeVisible();
  await expect(page.getByRole("link",{name:/view at publisher/i})).toHaveAttribute("href",/^https:\/\/www\.penguinrandomhouse\.com\/books\/.+\/9780441172719\/$/);
  const json = await (await request.get("/api"+path)).json();
  expect(json.description).toBe(text);
  expect(json.preferredEdition.pages).toBe(896);
  expect(json.editions[0]).toEqual(json.preferredEdition);
  expect(json).not.toHaveProperty("provenance");
  const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
  expect(schema.description).toBe(text);
  expect(schema.workExample[0].numberOfPages).toBe(896);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content",text);
});

test("leave warnings and unsupported copy out of the reader", {tag:"@BUK-158-AC02"}, async ({page})=>{
  const warned = decideIntroduction({...hobbitDraft, sensitiveContent:true});
  expect(warned.state).toBe("review_required");
  expect(warned).not.toHaveProperty("text");
  const unsupported = decideIntroduction({...hobbitDraft, notes:[]});
  expect(unsupported.state).toBe("rejected");
  expect(unsupported).not.toHaveProperty("text");
  await page.goto("/books/00a218bd-3005-59cd-9c23-13efb48abe5a");
  await expect(page.getByRole("heading",{name:"Moby-Dick"})).toBeVisible();
  await expect(page.getByRole("region",{name:"About the book"})).toHaveCount(0);
});

test("begin reading without scrolling past a full-height jacket", {tag:"@BUK-158-AC04"}, async ({page})=>{
  await page.setViewportSize({width:360,height:640});
  await page.goto(path);
  await expect(page.getByRole("heading",{name:"Dune",exact:true})).toBeInViewport();
  await expect(page.getByText("Frank Herbert",{exact:true})).toBeInViewport();
  await expect(page.getByRole("region",{name:"About the book"}).locator("p")).toBeInViewport();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
