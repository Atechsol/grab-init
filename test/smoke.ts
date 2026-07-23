import { getParserFor } from "../src/indexer/parser.js";

const brokenJs = `function add(1,b){
	return a+b;
    }`;

const parser = await getParserFor("example.js");
if (!parser) throw new Error("Expected a parser to be returned for a .js file");

const tree = parser.parse(brokenJs);
console.log(tree.rootNode.toString());
