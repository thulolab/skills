export const View = () => <p>// not a comment, nor /* this */</p>;
export const Other = () => {
  // inside
  return <p>{/* jsx comment */}</p>;
};
