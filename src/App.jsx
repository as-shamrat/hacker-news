import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import html2canvas from "html2canvas";
import axios from "axios";

// Lists in react

// const list = [
//   {
//     title: "React",
//     url: "https://react.dev/",
//     author: "Jordan Walke",
//     num_comments: 3,
//     points: 4,
//     objectID: 0,
//   },
//   {
//     title: "Redux",
//     url: "https://redux.js.org/",
//     author: "Dan Abramov, Andrew Clark",
//     num_comments: 2,
//     points: 5,
//     objectID: 1,
//   },
// ];
const API_ENDPOINT = "https://hn.algolia.com/api/v1/search?query=";
// const initialStories = [
//   {
//     title: "React",
//     url: "https://react.dev/",
//     author: "Jordan Walke",
//     num_comments: 3,
//     points: 4,
//     objectID: 0,
//   },
//   {
//     title: "Redux",
//     url: "https://redux.js.org/",
//     author: "Dan Abramov, Andrew Clark",
//     num_comments: 2,
//     points: 5,
//     objectID: 1,
//   },
// ];

// function getAsyncStories() {
//   return new Promise((resolve, reject) => {
//     setTimeout(() => {
//       resolve({ data: { stories: initialStories } });
//       // reject("Data unavailable");
//     }, 2000);
//   });
// }

function useStorageState(key, initialState = "") {
  const isMount = useRef(false);
  const [value, setValue] = useState(localStorage.getItem(key) || initialState);
  useEffect(() => {
    if (!isMount.current) {
      isMount.current = true;
    } else {
      console.log("A runs");
      localStorage.setItem(key, value);
    }
  }, [key, value]);

  return [value, setValue];
}

function storiesReducer(state, action) {
  switch (action.type) {
    case "FETCH_STORIES_INIT":
      return {
        ...state,
        isLoading: true,
        isError: false,
      };
    case "FETCH_STORIES_SUCCESS":
      return {
        ...state,
        data: action.payload,
        isLoading: false,
        isError: false,
      };
    case "FETCH_STORIES_ERROR":
      return {
        ...state,
        isLoading: false,
        isError: true,
      };
    case "REMOVE_STORIES":
      return {
        ...state,
        data: state.data.filter(
          (story) => story.objectID !== action.payload.objectID
        ),
      };
    default:
      throw new Error();
  }
}

function getSumCommnets(stories) {
  return stories.data.reduce((accu, cur) => accu + cur.num_comments, 0);
}

function App() {
  console.log("B:App");

  const [stories, dispatchStories] = useReducer(storiesReducer, {
    data: [],
    isLoading: false,
    isError: false,
  });
  const [searchTerm, setSearchTerm] = useStorageState("search", "React");
  const [apiUrl, setApiUrl] = useState(`${API_ENDPOINT}${searchTerm}`);

  const sumComments = useMemo(() => {
    return getSumCommnets(stories);
  }, [stories]);
  console.log("sumComments: ", sumComments);
  const handleFetchStories = useCallback(
    function () {
      dispatchStories({ type: "FETCH_STORIES_INIT" });
      axios
        .get(apiUrl)
        .then((result) => {
          // console.log("result: ", result);
          dispatchStories({
            type: "FETCH_STORIES_SUCCESS",
            payload: result.data.hits,
          });
        })
        .catch((err) => {
          console.log(err);
          dispatchStories({ type: "FETCH_STORIES_ERROR" });
        });
    },
    [apiUrl]
  );

  useEffect(() => {
    console.log("How many times do I log?");
    handleFetchStories();
  }, [handleFetchStories]);
  const handleSearch = function (e) {
    setSearchTerm(e.target.value);
  };
  const handleRemoveStory = useCallback((itemObjectID) => {
    dispatchStories({
      type: "REMOVE_STORIES",
      payload: { objectID: itemObjectID },
    });
  }, []);
  function handleSearchSubmit(e) {
    e.preventDefault();
    setApiUrl(`${API_ENDPOINT}${searchTerm}`);
  }

  return (
    <>
      <h1>My Hacker Stories</h1>
      <SearchForm
        onSearchInput={handleSearch}
        onSearchSubmit={handleSearchSubmit}
        searchTerm={searchTerm}
      />
      <hr />
      {stories.isError && <p>Something went wrong...</p>}
      {stories.isLoading ? (
        <p>Loading...</p>
      ) : (
        <List list={stories.data} onRemoveStory={handleRemoveStory} />
      )}
      <hr />
      <PrintPdf />
    </>
  );
}

// Meet Another React Component
function SearchForm({ searchTerm, onSearchSubmit, onSearchInput }) {
  return (
    <form onSubmit={onSearchSubmit}>
      <InputWithLable
        id="search"
        label="Search"
        type="text"
        value={searchTerm}
        onInputChange={onSearchInput}
        isFocused={true}
      >
        <strong>Search: </strong>
      </InputWithLable>
      <button type="submit" disabled={!searchTerm}>
        Submit
      </button>
    </form>
  );
}
const List = memo(function ({ list, onRemoveStory }) {
  console.log("B:List");
  return (
    <ul>
      {list.map(function ({ objectID, ...item }) {
        return (
          <Item
            key={objectID}
            objectID={objectID}
            {...item}
            onRemoveStory={onRemoveStory}
          />
        );
      })}
    </ul>
  );
});

function Item({
  title,
  author,
  num_comments,
  points,
  url,
  objectID,
  onRemoveStory,
}) {
  return (
    <li>
      <span>
        <a href={url}>{title}</a>
      </span>
      <span>{author}</span>
      <span>{num_comments}</span>
      <span>{points}</span>
      <span>
        <button onClick={() => onRemoveStory(objectID)}>Remove</button>
      </span>
    </li>
  );
}

function InputWithLable({ id, onInputChange, value, children, isFocused }) {
  const inputRef = useRef();
  useEffect(() => {
    if (isFocused && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isFocused]);
  return (
    <>
      <label htmlFor={id}>{children}</label>
      <input
        ref={inputRef}
        type="text"
        id={id}
        onChange={onInputChange}
        value={value}
      />
    </>
  );
}

function PrintPdf() {
  const ref = useRef();
  const handleDownload = async function () {
    const element = ref.current;
    const canvas = await html2canvas(element);
    const data = canvas.toDataURL("image/jpg");
    const link = document.createElement("a");

    if (typeof link.download === "string") {
      link.href = data;
      link.download = "image.jpg";
      document.body.appendChild(link);
      link.click();
    } else {
      window.open(data);
    }
  };
  return (
    <div>
      <button type="button" onClick={handleDownload}>
        Download
      </button>
      <div>I will not be in the image.</div>
      <div ref={ref}>I will be in the image.</div>
    </div>
  );
}

export default App;
